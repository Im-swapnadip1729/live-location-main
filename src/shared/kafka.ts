import { Kafka, logLevel } from "kafkajs";

import { env } from "./env.js";
import { logger } from "./logger.js";

type LocationCoordinate = {
	lat: number;
	lng: number;
};

type LocationEvent = LocationCoordinate & {
	eventId: string;
	userId: string;
	userName: string;
	userEmail: string;
	userPicture: string | null;
	recordedAt: string;
	receivedAt: string;
};

type LocationBatch = {
	batchId: string;
	createdAt: string;
	locations: LocationEvent[];
};

const brokers = env.KAFKA_BROKERS.split(",")
	.map((broker) => broker.trim())
	.filter(Boolean);

const kafka =
	brokers.length > 0
		? new Kafka({
				clientId: env.KAFKA_CLIENT_ID,
				brokers,
				logLevel: logLevel.NOTHING,
			})
		: null;

const producer = kafka?.producer();
const consumers = new Map<
	string,
	ReturnType<NonNullable<typeof kafka>["consumer"]>
>();
const startedConsumers = new Set<string>();

let producerConnected = false;

async function ensureProducer() {
	if (!producer) {
		return null;
	}

	if (!producerConnected) {
		await producer.connect();
		producerConnected = true;
	}

	return producer;
}

async function ensureConsumer(groupId: string) {
	if (!kafka) {
		return null;
	}

	let consumer = consumers.get(groupId);
	if (!consumer) {
		consumer = kafka.consumer({ groupId });
		consumers.set(groupId, consumer);
	}

	await consumer.connect();
	return consumer;
}

async function publishLocationBatch(batch: LocationBatch) {
	const currentProducer = await ensureProducer();
	if (!currentProducer) {
		return false;
	}

	await currentProducer.send({
		topic: env.KAFKA_TOPIC,
		messages: [{ value: JSON.stringify(batch) }],
	});

	return true;
}

async function startLocationBatchConsumer(
	groupId: string,
	onBatch: (batch: LocationBatch) => void | Promise<void>,
) {
	if (startedConsumers.has(groupId)) {
		return true;
	}

	const currentConsumer = await ensureConsumer(groupId);
	if (!currentConsumer) {
		return false;
	}

	await currentConsumer.subscribe({
		topic: env.KAFKA_TOPIC,
		fromBeginning: false,
	});

	await currentConsumer.run({
		eachMessage: async ({ message }) => {
			if (!message.value) {
				return;
			}

			try {
				const payload = JSON.parse(message.value.toString()) as LocationBatch;
				await onBatch(payload);
			} catch (error) {
				logger.error(error);
			}
		},
	});

	startedConsumers.add(groupId);

	return true;
}

export type { LocationBatch, LocationCoordinate, LocationEvent };
export { publishLocationBatch, startLocationBatchConsumer };
