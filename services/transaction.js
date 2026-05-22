const { Queue } = require("bullmq");
const redisConnection = require("../configs/redis");
const logger = require("../configs/logger");
const ClientRequest = require("../repository/models/clientRequestModel");
const { createJobs, createFlow } = require("./flow");
const getKenyanOperator = require("../utils/mno");


// BullMQ Queues
const b2cQueue = new Queue("b2c-queue", { connection: redisConnection });
const bbgQueue = new Queue("bbg-queue", { connection: redisConnection });
const bpbQueue = new Queue("bpb-queue", { connection: redisConnection });
const stkQueue = new Queue("stk-queue", { connection: redisConnection });
const statusQueue = new Queue("status-queue", { connection: redisConnection });
const stkStatusQueue = new Queue("stk-status-queue", { connection: redisConnection });
const airtelMoneyStkQueue = new Queue("airtel-money-stk-queue", { connection: redisConnection });
const airtelMoneyB2CQueue = new Queue("airtel-money-b2c-queue", { connection: redisConnection });

const TXN_QUEUE_MAP = {
	"STK": stkQueue,
	"BBG": bbgQueue,
	"BPB": bpbQueue,
	"B2C": b2cQueue,
	"STATUS_CHECK": statusQueue,
	"STK_STATUS_CHECK": stkStatusQueue
}

const AIRTEL_MONEY_TXN_QUEUE_MAP = {
	"STK": airtelMoneyStkQueue,
	"B2C": airtelMoneyB2CQueue
}

const saveClientRequest = async (data) => {
	const clientRequest = new ClientRequest(data);
	await clientRequest.save();
}

const executeTransaction = async (data) => {
	const {requestID, transactionId, requestPayload } = data;
	logger.info(`Starting transaction id: ${transactionId}`);
	try {
		
		const responsePayload = {
			transactionId,
			connectorId: requestID,
			responseCode: "2001",
			responseDescription: "Your service request is accepted successfully.",
			statusCode: "OK",
			statusCodeValue: 200
		}
		await saveClientRequest({
			requestID,
			requestPayload: { transactionId, ...requestPayload },
			responsePayload
		});
		if(!requestPayload.split){
			const mno = getKenyanOperator(requestPayload.receiver);
			const transactionQueue = mno === "Airtel" ? AIRTEL_MONEY_TXN_QUEUE_MAP[requestPayload.transactionType] : TXN_QUEUE_MAP[requestPayload.transactionType];
			await transactionQueue.add(`execute-${requestPayload.transactionType}`, {
				requestID: requestID,
				destination: requestPayload.receiver,
				amount: requestPayload.amount,
				transactionId: transactionId,
				remarks: requestPayload.remarks,
				accountNumber: requestPayload.accountNumber
			}, {
				attempts: 3,
				backoff: {
					type: "exponential",
					delay: 10000
				}
			});
		} else {
			const jobs = createJobs(data);
			await createFlow(data, jobs);
		}


		return responsePayload;
	} catch (err) {
		logger.error(`An error occurred while executing transaction: ${err.message}`);
		throw err;
	}
}

module.exports = {
	executeTransaction
}
