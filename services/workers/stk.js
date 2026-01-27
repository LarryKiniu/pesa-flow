const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");
const { stkRequest } = require("../daraja");
const authenticate = require("../auth");
const connectDB = require("../../repository/db");
const DarajaRequest = require("../../repository/models/darajaRequestModel");

connectDB().catch( error => logger.error(error.message));

const worker = new Worker("stk-queue", async (job) => {
	logger.info(`Job ${job.id} for STK started processing`);
	const { requestID, destination, amount, transactionId, remarks, accountNumber } = job.data;
	try {
		const token = await authenticate("STK");
		const stk_response = await stkRequest(
			token,
			destination,
			amount,
			transactionId,
			remarks,
			accountNumber
		);
	
		// Save the stk response in DB
		const darajaRequest = new DarajaRequest({
			requestID: requestID,
			transactionId: transactionId,
			requestType: "STK",
			requestPayload: stk_response.requestPayload,
			responsePayload: stk_response.responsePayload
		});
		await darajaRequest.save();
		// return results for logging
		return stk_response.responsePayload;
	} catch ( error ) {
		logger.error(`STK request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[stk-request-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[stk-request-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[stk-request-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[stk-request-worker] failed for job ${job.id} with error: ${error.message}`);
});
