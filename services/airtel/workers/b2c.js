const { Worker } = require("bullmq");
const redisConnection = require("../../../configs/redis");
const logger = require("../../../configs/logger");
const { b2cRequest } = require("../api");
const authenticate = require("../auth");
const connectDB = require("../../../repository/db");
const AirtelMoneyRequest = require("../../../repository/models/airtelMoneyRequestModel");
const AirtelMoneyResult = require("../../../repository/models/airtelMoneyResultModel");
const ClientRequest = require("../../../repository/models/clientRequestModel");
const sendCallback = require("../../sendCallback");

connectDB().catch( error => logger.error(error.message));

const findClientRequest = async ( requestID ) => {
	return await ClientRequest.findOne({
		"requestID": requestID
	});
}

const saveAirtelMoneyResult = async (clientRequest, airtelMoneyRequest, airtelMoneyResult) => {
	const status = airtelMoneyResult.data?.transaction?.status_code === "TS" ? "SUCCESS" : "FAILED";
	let record = {
		requestID: clientRequest.requestID,
		transactionId: clientRequest.requestPayload.transactionId,
		transactionType: clientRequest.requestPayload.transactionType,
		amount: airtelMoneyRequest.requestPayload.transaction.amount,
		airtelMoneyTransactionId: airtelMoneyResult.transaction?.airtel_money_id,
		status: status,
		remarks: clientRequest.requestPayload.remarks,
		callbackUrl: clientRequest.requestPayload.callbackUrl
	};

	const airtelMoneyRes = new AirtelMoneyResult(record)
	await airtelMoneyRes.save();
	return airtelMoneyRes;
}

const worker = new Worker("airtel-money-b2c-queue", async (job) => {
	logger.info(`Job ${job.id} for Airtel Money B2C started processing`);
	const { requestID, destination, amount, transactionId, remarks, accountNumber } = job.data;
	try {
		const token = await authenticate();
		const b2c_response = await b2cRequest(
			token,
			destination,
			amount,
			transactionId,
			remarks,
			accountNumber
		);
		logger.info(`Airtel Money B2C response received for transactionId: ${transactionId}`);
	
		// Save the bbg response in DB
		const airtelMoneyRequest = new AirtelMoneyRequest({
			requestID: requestID,
			transactionId: transactionId,
			requestType: "B2C",
			requestPayload: b2c_response.requestPayload,
			responsePayload: b2c_response.responsePayload
		});
		await airtelMoneyRequest.save();

		const originalClientRequest = await findClientRequest(requestID);
		const { callbackUrl } = originalClientRequest.requestPayload;
		const airtelMoneyResult = await saveAirtelMoneyResult(originalClientRequest, airtelMoneyRequest, b2c_response);
		
		let record = {
			callbackUrl: callbackUrl,
			transactionId: originalClientRequest.requestPayload.transactionId,
			connectorId: originalClientRequest.responsePayload.connectorId,
			transactionStatus: airtelMoneyResult.status,
			airtelMoneyTransactionId: airtelMoneyResult.mpesaTransactionId,
			additionalInfo: {
				result: b2c_response.responsePayload
			}
		}
		await sendCallback(record);
		// return results for logging
		return b2c_response.responsePayload;
	} catch ( error ) {
		logger.error(`Airtel Money B2C request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

worker.on("ready", () => {
	logger.info("[airtel-money-b2c-request-worker] ready!");
});

worker.on("error", (error) => {
	logger.error(`[airtel-money-b2c-request-worker] error: ${error.message}`);
});

worker.on("completed", (job, result) => {
	logger.info(`[airtel-money-b2c-request-worker] completed job ${job.id}`);
});

worker.on("failed", (job, error) => {
	logger.error(`[airtel-money-b2c-request-worker] failed for job ${job.id} with error: ${error.message}`);
});
