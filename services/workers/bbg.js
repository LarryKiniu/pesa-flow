
const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");
const { bbgRequest } = require("../daraja");
const authenticate = require("../auth");
const connectDB = require("../../repository/db");
const DarajaRequest = require("../../repository/models/darajaRequestModel");

connectDB().catch( error => logger.error(error.message));

const worker = new Worker("bbg-queue", async (job) => {
	logger.info(`Job ${job.id} for BBG started processing`);
	const { requestID, destination, amount, transactionId, remarks, accountNumber } = job.data;
	try {
		const token = await authenticate("BBG");
		const bbg_response = await bbgRequest(
			token,
			destination,
			amount,
			transactionId,
			remarks,
			accountNumber
		);
	
		// Save the bbg response in DB
		const darajaRequest = new DarajaRequest({
			requestID: requestID,
			transactionId: transactionId,
			requestType: "BBG",
			requestPayload: bbg_response.requestPayload,
			responsePayload: bbg_response.responsePayload
		});
		await darajaRequest.save();
		// return results for logging
		return bbg_response.responsePayload;
	} catch ( error ) {
		logger.error(`BBG request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[bbg-request-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[bbg-request-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[bbg-request-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[bbg-request-worker] failed for job ${job.id} with error: ${error.message}`);
});
