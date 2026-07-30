import winston from "winston";
import { env } from "./env.js";

const isProduction = env.NODE_ENV === "production";

const logger = winston.createLogger({
	level: env.LOG_LEVEL ?? (isProduction ? "info" : "debug"),
	format: winston.format.combine(
		winston.format.timestamp(),
		winston.format.errors({ stack: true }),
		winston.format.splat(),
		winston.format.json(),
	),
	defaultMeta: {
		service: env.SERVICE_NAME ?? "live-location",
	},
	transports: [
		new winston.transports.Console({
			format: winston.format.combine(
				winston.format.colorize(),
				winston.format.printf(
					({ timestamp, level, message, stack, ...meta }) => {
						const extra = Object.keys(meta).length
							? ` ${JSON.stringify(meta)}`
							: "";
						const output = stack ?? message;
						return `${timestamp as string} [${level}]: ${output}${extra}`;
					},
				),
			),
		}),
	],
});

export { logger };
