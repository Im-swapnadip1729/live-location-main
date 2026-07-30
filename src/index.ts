import http from "node:http";

import { app } from "./app.js";
import { ensureDatabaseSchema } from "./shared/db/index.js";
import { env } from "./shared/env.js";
import { startLocationHistoryProcessor } from "./shared/location-processor.js";
import { logger } from "./shared/logger.js";
import { io } from "./shared/socket.js";

async function main() {
	try {
		await ensureDatabaseSchema();
		await startLocationHistoryProcessor();

		const server = http.createServer(app);
		io.attach(server);

		server.listen(env.PORT, () => {
			logger.info(`Server is running on port ${env.PORT}`);
		});
	} catch (error) {
		logger.error(error);
	}
}

main();
