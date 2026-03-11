const { Worker, WaitingChildrenError } = require("bullmq");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");
const { stkRequest, stkConfirm, bbgRequest, bpbRequest, b2cRequest } = require("../daraja");
const authenticate = require("../auth");
const connectDB = require("../../repository/db");
const ClientRequest = require("../../repository/models/clientRequestModel");
const DarajaRequest = require("../../repository/models/darajaRequestModel");
const SplitResult = require("../../repository/models/splitResultModel");
connectDB().catch( error => logger.error(error.message));

const TXN_MAP = {
	"BBG": bbgRequest,
	"BPB": bpbRequest,
	"B2C": b2cRequest
}


const splitStkRequestWorker = new Worker("split-stk-request-queue", async (job) => {
	try{
		logger.info(`Split STK request initiated ${job.id}`);
		const { requestID, phone, amount, transactionId, attempts } = job.data;
		const token = await authenticate("STK");
		const stk_response = await stkRequest(
			token,
			phone,
			amount,
			transactionId,
			"OK",
			""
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
		return {
			phone,
			amount,
			requestID,
			transactionId,
			attempts,
			stkRequestsResults: stk_response.responsePayload
		};
	} catch ( error ) {
		logger.error(`Split STK request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

splitStkRequestWorker.on("ready", () => {
	logger.info("[split-stk-request-worker] ready!");
});

splitStkRequestWorker.on("error", (error) => {
	logger.error(`[split-stk-request-worker] error: ${error.message}`);
});

splitStkRequestWorker.on("completed", (job, result) => {
	logger.info(`[split-stk-request-worker] completed job ${job.id}`);
});

splitStkRequestWorker.on("failed", (job, error) => {
	logger.error(`[split-stk-request-worker] failed for job ${job.id} with error: ${error.message}`);
});

const splitStkStatusWorker = new Worker("split-stk-status-queue", async (job) => {
	logger.info(`Split STK Status initiated  ${job.id}`);
	try {
		const childJobs = await job.getChildrenValues();
		const promises = Object.values(childJobs).map( jobResults => new Promise( (resolve, reject) => {
			authenticate("STK_STATUS_CHECK")
			.then( response => {
				const token = response;
				if(!jobResults.stkRequestsResults){
					return {
						ResultCode: "500.001.1001",
						ResultDesc: "Unable to lock subscriber, a transaction is already in progress for the current subscriber"
					}
				} else {
					const { CheckoutRequestID } = jobResults.stkRequestsResults;
					return stkConfirm(token, CheckoutRequestID);
				}
			})
			.then( async response => {
				const status = Number(response.responsePayload.ResultCode) === 0 ? "SUCCESS" : "FAILED";
				// Save the stk status check in the DB
				const darajaRequest = new DarajaRequest({
					requestID: jobResults.requestID,
					transactionId: jobResults.transactionId,
					requestType: "STK_STATUS_CHECK",
					requestPayload: response.requestPayload,
					responsePayload: response.responsePayload
				});
				await darajaRequest.save();
				resolve({
					phone: jobResults.phone,
					amount: jobResults.amount,
					attempts: jobResults.attempts,
					status: status,
					stkRequestsResults: jobResults.stkRequestsResults,
					stkConfirmationResults: response.responsePayload
				});
			});
		}));
		const response = await Promise.all(promises);
		return response;
	} catch ( error ) {
		logger.error(`Split STK Status request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection,
	limiter: {
		max: 10,
		duration: 30000,
		groupKey: "transactionId"
	}
});

splitStkStatusWorker.on("ready", () => {
	logger.info("[split-stk-status-worker] ready!");
});

splitStkStatusWorker.on("error", (error) => {
	logger.error(`[split-stk-status-worker] error: ${error.message}`);
});

splitStkStatusWorker.on("completed", (job, result) => {
	logger.info(`[split-stk-status-worker] completed job ${job.id}`);
});

splitStkStatusWorker.on("failed", (job, error) => {
	logger.error(`[split-stk-status-worker] failed for job ${job.id} with error: ${error.message}`);
});

const splitB2mWorker = new Worker("split-b2m-queue", async (job, token) => {
	logger.info(`Job ${job.id} for Split B2M started processing`);
	const { requestID, destination, amount, transactionId, remarks, accountNumber, requestPayload } = job.data;
	try {
		const childJobs = await job.getChildrenValues();
		let uniqueChildJobs = {};
		Object.values(childJobs).forEach( childJob => {
			childJob.forEach( cJob => {
				if(!uniqueChildJobs[cJob.phone]){
					uniqueChildJobs[cJob.phone] = cJob;
				} else {
					if(cJob.attempts > uniqueChildJobs[cJob.phone].attempts){
						uniqueChildJobs[cJob.phone] = cJob;
					}
				}
			})
		});
		const { transactionType } = requestPayload;
		let step = job.data.step;
		let results = {
			destination: requestPayload.receiver,
			amountExpected: requestPayload.amount,
			amountSettled: 0,
			stk: [],
			b2mResponse: {}
		}
		let amountToDeduct = 0;
		let amountToSend = 0;
		while( step !== "finish" ){
			switch(step){
				case 
					"initial": {
					amountToDeduct = Object.values(uniqueChildJobs).reduce((sum, jobResult) => {
						if(jobResult.stkConfirmationResults === undefined || jobResult.status !== "SUCCESS"){
							sum += Number(jobResult.amount);
						}
						return sum;
					}, 0);
					amountToSend = Number(requestPayload.amount) - amountToDeduct;
					await job.updateData({
						step: "second",
						transactionId: transactionId,
						requestID: requestID,
						requestPayload: requestPayload
					});
					step = "second";
					break;
				}
				case
					"second": {
						const shouldWait = await job.moveToWaitingChildren(token);
						if(!shouldWait){
							if(amountToSend > 0){
								results.amountSettled = amountToSend;
								const accessToken = await authenticate(transactionType);
								const runTransaction = TXN_MAP[transactionType];
								const response = await runTransaction(
									accessToken,
									requestPayload.receiver,
									amountToSend,
									transactionId,
									requestPayload.remarks,
									requestPayload.accountNumber
								);
								logger.info(`Split B2M response received for transaction: ${transactionId}`);
								results.b2mResponse = response;
								// Save the bbg response in DB
								const darajaRequest = new DarajaRequest({
									requestID: requestID,
									transactionId: transactionId,
									requestType: transactionType,
									requestPayload: response.requestPayload,
									responsePayload: response.responsePayload
								});
								await darajaRequest.save();
								Object.values(uniqueChildJobs).forEach( jobResult => results.stk.push({
									phone: jobResult.phone,
									amount: jobResult.amount,
									status: jobResult.status,
									stkRequestsResults: jobResult.stkRequestsResults,
									stkConfirmationResults: jobResult.stkConfirmationResults
								})
								);
							} else {
								logger.info("STK requests were unsuccessful and the amount to send to merchant is 0");
							}
							await job.updateData({
								step: "finish",
								...job.data
							});
							step = "finish";
							return results;
						} else {
							await job.updateData({
								step: "initial",
								transactionId: transactionId,
								requestID: requestID,
								requestPayload: requestPayload
							});
							step = "initial";
							throw new WaitingChildrenError();
						}
					}
				default: {
					throw new Error("Invalid split step");
				}
			}
		}
	} catch ( error ) {
		logger.error(`B2M request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

splitB2mWorker.on("ready", () => {
	logger.info("[split-b2m-worker] ready!");
});

splitB2mWorker.on("error", (error) => {
	logger.error(`[split-b2m-worker] error: ${error.message}`);
});

splitB2mWorker.on("completed", (job, result) => {
	logger.info(`[split-b2m-worker] completed job ${job.id}`);
});

splitB2mWorker.on("failed", (job, error) => {
	logger.error(`[split-b2m-worker] failed for job ${job.id} with error: ${error.message}`);
});

const splitTxnWorker = new Worker("split-txn-queue", async (job) => {
	logger.info(`Job ${job.id} for Split transaction started processing`);
	const { requestID, transactionId } = job.data;
	try{
		const childJobs = await job.getChildrenValues();
		const splitTransaction = Object.values(childJobs)[0];
		const splitResult = new SplitResult({
			requestID: requestID,
			transactionId: transactionId,
			...splitTransaction
		})
		await splitResult.save();
		return splitTransaction;
	} catch ( error ) {
		logger.error(`Split transaction request failed with error: ${error.message}`);
		throw error;
	}
}, {
	connection: redisConnection
});

splitTxnWorker.on("ready", () => {
	logger.info("[split-txn-worker] ready!");
});

splitTxnWorker.on("error", (error) => {
	logger.error(`[split-txn-worker] error: ${error.message}`);
});

splitTxnWorker.on("completed", (job, result) => {
	logger.info(`[split-txn-worker] completed job ${job.id}`);
});

splitTxnWorker.on("failed", (job, error) => {
	logger.error(`[split-txn-worker] failed for job ${job.id} with error: ${error.message}`);
});
