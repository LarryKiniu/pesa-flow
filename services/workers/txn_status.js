const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");
const { transactionStatus } = require("../daraja");
const authenticate = require("../auth");
const connectDB = require("../../repository/db");
const DarajaRequest = require("../../repository/models/darajaRequestModel");

connectDB().catch( error => logger.error(error.message));

const findDarajaRequest = async ( transactionId ) => {
	return await DarajaRequest.findOne({
		"transactionId": transactionId
	});
}

const worker = new Worker("status-queue", async (job) => {
	logger.info(`Job ${job.id} for Transaction Status started processing`);
	const { requestID, transactionId } = job.data;
	try {
		const token = await authenticate("STATUS_CHECK");
		const originalDarajaRequest = await findDarajaRequest(transactionId);
		const { OriginatorConversationID } = originalDarajaRequest.responsePayload;
		const status_response = await transactionStatus(
			token,
			transactionId,
			OriginatorConversationID
		);
	
		// Save the bbg response in DB
		const darajaRequest = new DarajaRequest({
			requestID: requestID,
			transactionId: transactionId,
			requestType: "STATUS_CHECK",
			requestPayload: status_response.requestPayload,
			responsePayload: status_response.responsePayload
		});
		await darajaRequest.save();
		// return results for logging
		return status_response.responsePayload;
	} catch ( error ) {
		logger.error(`Transaction Status request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[status-check-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[status-check-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[status-check-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[status-check-worker] failed for job ${job.id} with error: ${error.message}`);
});
