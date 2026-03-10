const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");
const { b2cRequest } = require("../daraja");
const authenticate = require("../auth");
const connectDB = require("../../repository/db");
const DarajaRequest = require("../../repository/models/darajaRequestModel");

connectDB().catch( error => logger.error(error.message));

const worker = new Worker("b2c-queue", async (job) => {
	logger.info(`Job ${job.id} for B2C started processing`);
	const { requestID, destination, amount, transactionId, remarks, accountNumber } = job.data;
	try {
		const token = await authenticate("B2C");
		const b2c_response = await b2cRequest(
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
			requestType: "B2C",
			requestPayload: b2c_response.requestPayload,
			responsePayload: b2c_response.responsePayload
		});
		await darajaRequest.save();
		// return results for logging
		return b2c_response.responsePayload;
	} catch ( error ) {
		logger.error(`B2C request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[b2c-request-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[b2c-request-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[b2c-request-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[b2c-request-worker] failed for job ${job.id} with error: ${error.message}`);
});
