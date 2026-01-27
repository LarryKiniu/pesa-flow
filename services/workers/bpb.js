const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");
const { bpbRequest } = require("../daraja");
const authenticate = require("../auth");
const connectDB = require("../../repository/db");
const DarajaRequest = require("../../repository/models/darajaRequestModel");

connectDB().catch( error => logger.error(error.message));

const worker = new Worker("bpb-queue", async (job) => {
	logger.info(`Job ${job.id} for BPB started processing`);
	const { requestID, destination, amount, transactionId, remarks, accountNumber } = job.data;
	try {
		const token = await authenticate("BPB");
		const bpb_response = await bpbRequest(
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
			requestType: "BPB",
			requestPayload: bpb_response.requestPayload,
			responsePayload: bpb_response.responsePayload
		});
		await darajaRequest.save();
		// return results for logging
		return bpb_response.responsePayload;
	} catch ( error ) {
		logger.error(`BPB request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[bpb-request-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[bpb-request-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[bpb-request-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[bpb-request-worker] failed for job ${job.id} with error: ${error.message}`);
});
