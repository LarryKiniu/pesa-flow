const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");

const worker = new Worker("callback-queue", async (job) => {
	logger.info(`Job ${job.id} for callback started`);
	const { callbackUrl, ...data } = job.data;
	try {
		await axios.post(callbackUrl, data, {
			headers: {
				"deviceId": data.connectorId,
				"deviceType": `MPESA_GATEWAY`,
				"Content-Type": "application/json"
			}
		});
	} catch (error) {
		console.error(error);
		logger.error(error.message);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[callback-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[callback-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[callback-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[callback-worker] failed for job ${job.id} with error: ${error.message}`);
});
