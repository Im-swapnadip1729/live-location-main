import { db } from "./db/index.js";
import { locationHistory } from "./db/schema/location-history.js";
import { env } from "./env.js";
import { type LocationBatch, startLocationBatchConsumer } from "./kafka.js";
import { logger } from "./logger.js";

async function storeLocationBatch(batch: LocationBatch) {
	if (batch.locations.length === 0) {
		return;
	}

	await db
		.insert(locationHistory)
		.values(
			batch.locations.map((location) => ({
				eventId: location.eventId,
				userId: location.userId,
				lat: location.lat,
				lng: location.lng,
				recordedAt: new Date(location.recordedAt),
			})),
		)
		.onConflictDoNothing({ target: locationHistory.eventId });
}

async function startLocationHistoryProcessor() {
	const started = await startLocationBatchConsumer(
		env.KAFKA_HISTORY_CONSUMER_GROUP,
		async (batch) => {
			await storeLocationBatch(batch);
			logger.info(`Stored ${batch.locations.length} location events`);
		},
	);

	if (!started) {
		logger.warn(
			"Location history processor could not start because Kafka is unavailable",
		);
	}
}

export { startLocationHistoryProcessor, storeLocationBatch };
