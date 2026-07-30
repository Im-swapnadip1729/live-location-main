import { randomUUID } from "node:crypto";

import { Server } from "socket.io";

import {
	type AuthenticatedUser,
	findUserById,
} from "../module/auth/service.js";
import { env } from "./env.js";
import {
	type LocationBatch,
	type LocationEvent,
	publishLocationBatch,
	startLocationBatchConsumer,
} from "./kafka.js";
import { logger } from "./logger.js";
import { sessionMiddleware } from "./session.js";

type SocketLocationPayload = {
	eventId?: string;
	lat: number;
	lng: number;
	recordedAt?: string;
};

type SocketUser = {
	user: AuthenticatedUser;
};

const io = new Server();
const latestLocations = new Map<string, LocationEvent>();
const pendingEvents: LocationEvent[] = [];
const recentEventIds = new Map<string, number>();
const connectedSocketsByUserId = new Map<string, Set<string>>();

let batchTimer: NodeJS.Timeout | null = null;

function isValidCoordinate(value: unknown) {
	return typeof value === "number" && Number.isFinite(value);
}

function isDuplicateEvent(eventId: string) {
	const now = Date.now();
	const seenAt = recentEventIds.get(eventId);
	if (seenAt && now - seenAt < 5 * 60 * 1000) {
		return true;
	}

	recentEventIds.set(eventId, now);
	if (recentEventIds.size > 5000) {
		for (const [seenEventId, timestamp] of recentEventIds.entries()) {
			if (now - timestamp > 5 * 60 * 1000) {
				recentEventIds.delete(seenEventId);
			}
			if (recentEventIds.size <= 2500) {
				break;
			}
		}
	}

	return false;
}

function buildSnapshot() {
	return Array.from(latestLocations.values());
}

function addSocketForUser(userId: string, socketId: string) {
	const sockets = connectedSocketsByUserId.get(userId) ?? new Set<string>();
	sockets.add(socketId);
	connectedSocketsByUserId.set(userId, sockets);
}

function removeSocketForUser(userId: string, socketId: string) {
	const sockets = connectedSocketsByUserId.get(userId);
	if (!sockets) {
		return false;
	}

	sockets.delete(socketId);
	if (sockets.size > 0) {
		return false;
	}

	connectedSocketsByUserId.delete(userId);
	latestLocations.delete(userId);
	return true;
}

function queueLocationUpdate(
	user: AuthenticatedUser,
	payload: SocketLocationPayload,
) {
	if (!isValidCoordinate(payload.lat) || !isValidCoordinate(payload.lng)) {
		return null;
	}

	const eventId = payload.eventId ?? randomUUID();
	if (isDuplicateEvent(eventId)) {
		return null;
	}

	const receivedAt = new Date().toISOString();
	const locationEvent: LocationEvent = {
		eventId,
		userId: user.id,
		userName: user.name,
		userEmail: user.email,
		userPicture: user.picture,
		lat: payload.lat,
		lng: payload.lng,
		recordedAt: payload.recordedAt ?? receivedAt,
		receivedAt,
	};

	latestLocations.set(user.id, locationEvent);
	pendingEvents.push(locationEvent);
	return locationEvent;
}

async function flushPendingEvents() {
	if (pendingEvents.length === 0) {
		return;
	}

	const batch: LocationBatch = {
		batchId: randomUUID(),
		createdAt: new Date().toISOString(),
		locations: pendingEvents.splice(0, pendingEvents.length),
	};

	try {
		const sent = await publishLocationBatch(batch);
		if (sent) {
			logger.info(
				`Published ${batch.locations.length} location events to Kafka`,
			);
			return;
		}

		io.emit("server:locations:batch", batch);
	} catch (error) {
		logger.error(error);
		io.emit("server:locations:batch", batch);
	}
}

async function startLocationPipeline() {
	if (!batchTimer) {
		batchTimer = setInterval(() => {
			void flushPendingEvents();
		}, 10_000);
		batchTimer.unref();
	}

	await startLocationBatchConsumer(
		env.KAFKA_SOCKET_CONSUMER_GROUP,
		async (batch) => {
			io.emit("server:locations:batch", batch);
		},
	);
}

io.use((socket, next) => {
	sessionMiddleware(socket.request as never, {} as never, next as never);
});

io.use(async (socket, next) => {
	try {
		const sessionRequest = socket.request as never as {
			session?: {
				passport?: {
					user?: unknown;
				};
			};
		};

		const sessionUserId = sessionRequest.session?.passport?.user;

		if (typeof sessionUserId === "string") {
			const user = await findUserById(sessionUserId);
			if (user) {
				socket.data.user = user;
			} else {
				socket.data.user = null;
			}
		} else {
			// Allow anonymous connections (view-only)
			socket.data.user = null;
		}

		next();
	} catch (error) {
		next(error as Error);
	}
});

io.on("connection", (socket) => {
	const user = socket.data.user as SocketUser["user"] | null;

	if (user) {
		logger.info(`New authenticated socket connected: ${socket.id}`, {
			userId: user.id,
			email: user.email,
		});

		addSocketForUser(user.id, socket.id);
	} else {
		logger.info(`New anonymous socket connected: ${socket.id}`);
	}

	socket.emit("server:locations:snapshot", {
		batchId: "snapshot",
		createdAt: new Date().toISOString(),
		locations: buildSnapshot(),
	});

	if (user) {
		socket.on("client:location:update", (data: SocketLocationPayload) => {
			const locationEvent = queueLocationUpdate(user, data);
			if (!locationEvent) {
				return;
			}

			logger.info("Queued location update", {
				userId: user.id,
				eventId: locationEvent.eventId,
			});
		});
	}

	socket.on("disconnect", () => {
		if (user) {
			const removed = removeSocketForUser(user.id, socket.id);
			if (removed) {
				socket.broadcast.emit("server:location:remove", { userId: user.id });
			}

			logger.info(`Socket disconnected: ${socket.id}`, {
				userId: user.id,
				lastSocket: removed,
			});
		} else {
			logger.info(`Anonymous socket disconnected: ${socket.id}`);
		}
	});
});

void startLocationPipeline().catch((error) => {
	logger.error(error);
	logger.warn(
		"Kafka pipeline failed to start; falling back to in-memory batching",
	);
});

export { io };
