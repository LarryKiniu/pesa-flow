const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../../configs/redis");
const logger = require("../../../configs/logger");
const { stkRequest } = require("../api");
const authenticate = require("../auth");
const connectDB = require("../../../repository/db");
const AirtelMoneyRequest = require("../../../repository/models/airtelMoneyRequestModel");

connectDB().catch( error => logger.error(error.message));

const worker = new Worker("airtel-money-stk-queue", async (job) => {
	logger.info(`Job ${job.id} for Airtel Money STK started processing`);
	const { requestID, destination, amount, transactionId, remarks, accountNumber } = job.data;
	try {
		const token = await authenticate();
		console.log("token", token);
		const stk_response = await stkRequest(
			token,
			destination,
			amount,
			transactionId,
			remarks,
			accountNumber
		);
	
		// Save the stk response in DB
		const airtelMoneyRequest = new AirtelMoneyRequest({
			requestID: requestID,
			transactionId: transactionId,
			requestType: "STK",
			requestPayload: stk_response.requestPayload,
			responsePayload: stk_response.responsePayload
		});
		await airtelMoneyRequest.save();
		// return results for logging
		return stk_response.responsePayload;
	} catch ( error ) {
		logger.error(`Airtel Money STK request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[airtel-money-stk-request-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[airtel-money-stk-request-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[airtel-money-stk-request-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[airtel-money-stk-request-worker] failed for job ${job.id} with error: ${error.message}`);
});
