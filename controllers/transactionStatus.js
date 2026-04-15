const logger = require("../configs/logger");
const DarajaRequest = require("../repository/models/darajaRequestModel");
const DarajaResult = require("../repository/models/darajaResultModel");
const { executeTransaction } = require("../services/transaction");
const { nanoid } = require("nanoid");
const { Queue } = require("bullmq");
const redisConnection = require("../configs/redis");
const statusQueue = new Queue("status-queue", { connection: redisConnection });

const findDarajaResult = async ( transactionId ) => {
	return await DarajaResult.findOne({
		"transactionId": transactionId
	});
}

const findDarajaRequest = async( transactionId ) => {
	return await DarajaRequest.findOne({
		"transactionId": transactionId
	});
}

const handleTransactionStatusResponse = async (req, res, next) => {
	req.log.info("Processing transaction status response");
	try{
		const transactionId = req.query.transactionId;
		if(!transactionId){
			logger.error(`Invalid transactionId: ${transactionId}`);
			return res.status(400).json({ statusCode: "Error", statusCodeValue: 400 });
		}
		const darajaResult = await findDarajaResult(transactionId);
		const darajaRequest = await findDarajaRequest(transactionId);	

		if(!darajaRequest){
			logger.error(`No Daraja request found for transactionId: ${transactionId}`);
			const responsePayload = {
				transactionId: transactionId,
				connectorId: transactionId,
				transactionStatus: "FAILED",
				mpesaTransactionId: "UDF1000000",
				responseCode: "2033",
				responseDescription:`No Daraja request found for transactionId: ${transactionId}` 
			}
			return res.status(200).json(responsePayload);
		}

		if(!darajaResult){
			logger.error(`No Daraja response found for transactionId: ${transactionId}`);
			const requestID = nanoid();
			await statusQueue.add(`execute-status-check`, {
				requestID: requestID,
				transactionId: transactionId	
			}, {
				attempts: 3,
				backoff: {
					type: "exponential",
					delay: 10000
				}
			});	
			return res.status(404).json({ statusCode: "Error", statusCodeValue: 404 });
		}

		const responsePayload = {
			transactionId: darajaResult.transactionId,
			connectorId: darajaResult.requestID,
			transactionStatus: darajaResult.status,
			mpesaTransactionId: darajaResult.mpesaTransactionId,
			responseCode: darajaRequest.responsePayload.ResponseCode,
			responseDescription: darajaRequest.responsePayload.ResponseDescription
		}

		res.status(200).json(responsePayload);
	} catch (error) {
		logger.error(error.message);
		next(error);
	}
}

module.exports = handleTransactionStatusResponse;
