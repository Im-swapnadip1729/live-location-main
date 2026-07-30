import "dotenv/config";
import z from "zod";

const envSchema = z.object({
	PORT: z.string().default("3000"),
	SERVICE_NAME: z.string().default("live-location"),
	LOG_LEVEL: z.string().default("info"),
	NODE_ENV: z
		.enum(["development", "production", "test"])
		.default("development"),
	DATABASE_URL: z.string(),
	SESSION_SECRET: z.string().default("dev-session-secret"),
	APP_URL: z.string().default("http://localhost:3000"),
	GOOGLE_CLIENT_ID: z.string().default(""),
	GOOGLE_CLIENT_SECRET: z.string().default(""),
	GOOGLE_CALLBACK_URL: z
		.string()
		.default("http://localhost:3000/auth/google/callback"),
	KAFKA_BROKERS: z.string().default("localhost:9092"),
	KAFKA_CLIENT_ID: z.string().default("live-location"),
	KAFKA_SOCKET_CONSUMER_GROUP: z.string().default("live-location-socket-group"),
	KAFKA_HISTORY_CONSUMER_GROUP: z
		.string()
		.default("live-location-history-group"),
	KAFKA_TOPIC: z.string().default("live-location.locations"),
});

async function getEnv(process: NodeJS.Process) {
	const data = await envSchema.safeParseAsync(
		process.env as Record<string, unknown>,
	);
	if (!data.success || !data.data) {
		throw new Error("Invalid environment variables");
	}
	return data.data;
}

const env = await getEnv(process);

Object.freeze(env);

export { env };
