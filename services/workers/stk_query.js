
const { Worker } = require("bullmq");
const axios = require("axios");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");
const { stkConfirm } = require("../daraja");
const authenticate = require("../auth");
const connectDB = require("../../repository/db");
const DarajaRequest = require("../../repository/models/darajaRequestModel");
const ClientRequest = require("../../repository/models/clientRequestModel");
const sendCallback = require("../../services/sendCallback");

connectDB().catch( error => logger.error(error.message));

const findClientRequest = async ( requestID ) => {
	return await ClientRequest.findOne({
		"requestID": requestID
	});
}

const findDarajaRequest = async ( transactionId, requestType ) => {
	return await DarajaRequest.findOne({
		"transactionId": transactionId,
		"requestType": requestType
	});
}

const worker = new Worker("stk-status-queue", async (job) => {
	logger.info(`Job ${job.id} for STK Status Check started processing`);
	const { transactionId, requestID } = job.data;
	try {
		const originalDarajaRequest = await findDarajaRequest(transactionId, "STK");
		const originalClientRequest = await findClientRequest(requestID);
		const { CheckoutRequestID } = originalDarajaRequest.responsePayload;
		const token = await authenticate("STK_STATUS_CHECK");
		const stkConfirm_response = await stkConfirm(token, CheckoutRequestID);
		const status = Number(stkConfirm_response.responsePayload.ResultCode) === 0 ? "SUCCESS" : "FAILED";
		// Save the stk status check response in DB
		const darajaRequest = new DarajaRequest({
			requestID: requestID,
			transactionId: transactionId,
			requestType: "STK_STATUS_CHECK",
			requestPayload: stkConfirm_response.requestPayload,
			responsePayload: stkConfirm_response.responsePayload
		});
		await darajaRequest.save();

		let record = {
			callbackUrl: originalClientRequest.requestPayload.callbackUrl,
			transactionId: transactionId,
			connectorId: requestID,
			transactionStatus: status
		}

		await sendCallback(record);
		// return results for logging
		return stkConfirm_response.responsePayload;
	} catch ( error ) {
		logger.error(`STK Status Check request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[stk-status-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[stk-status-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[stk-status-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[stk-status-worker] failed for job ${job.id} with error: ${error.message}`);
});
