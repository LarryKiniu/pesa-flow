const { nanoid } = require("nanoid");
const sendCallback = require("../services/sendCallback");
const logger = require("../configs/logger");
const { validateTxnStatusCallback } = require("../validators/txnStatusCallback");
const ClientRequest = require("../repository/models/clientRequestModel");
const DarajaRequest = require("../repository/models/darajaRequestModel");
const DarajaResult = require("../repository/models/darajaResultModel");

const saveClientRequest = async (data) => {
	const clientRequest = new ClientRequest(data);
	await clientRequest.save();
}

const findDarajaRequest = async ( OriginatorConversationID, ConversationID ) => {
	return await DarajaRequest.findOne({
		"responsePayload.OriginatorConversationID": OriginatorConversationID,
		"responsePayload.ConversationID": ConversationID
	});
}

const findOriginalDarajaRequest = async ( OriginatorConversationID ) => {
	return await DarajaRequest.findOne({
		"responsePayload.OriginatorConversationID": OriginatorConversationID
	});
}

const findClientRequest = async ( requestID ) => {
	return await ClientRequest.findOne({
		"requestID": requestID
	});
}

const saveDarajaResult = async (clientRequest, darajaRequest, darajaResult) => {
	let status;
	let amount;
	if(!darajaResult.Result.ResultParameters){
		status = "FAILED";
		amount = clientRequest.requestPayload.amount;
	} else {
		const { ResultParameter } = darajaResult.Result.ResultParameters;
		let amountObject = ResultParameter.filter( obj => obj.Key === "Amount" )[0];
		amount =  amountObject.Value;
		let transactionStatus = ResultParameter.filter( obj => obj.Key === "TransactionStatus" )[0];
		status = transactionStatus.Value === "Completed" ? "SUCCESS" : "FAILED";
	}
	let record = {
		requestID: clientRequest.requestID,
		transactionId: clientRequest.requestPayload.transactionId,
		transactionType: clientRequest.requestPayload.transactionType,
		amount: amount,
		mpesaTransactionId: darajaResult.Result.TransactionID,
		status: status,
		remarks: clientRequest.requestPayload.remarks,
		partyA: darajaRequest.requestPayload.PartyA,
		partyB: "",
		otherTransactionId: darajaResult.Result.OriginatorConversationID,
		conversationId: darajaResult.Result.ConversationID,
		callbackUrl: clientRequest.requestPayload.callbackUrl
	};

	const darajaRes = new DarajaResult(record)
	await darajaRes.save();
	return darajaRes;
}



const handleTxnStatusResponse = async (req, res, next) => {
	req.log.info("Processing txn status response");
	try{
		console.log(req.body);
		const validTxnStatusCallback = validateTxnStatusCallback(req.body);
		const { OriginatorConversationID, ConversationID } = req.body.Result;
		const darajaRequest = await findDarajaRequest(OriginatorConversationID, ConversationID);
		if(!darajaRequest){
			logger.error(`No daraja request found for OriginatorConversationID: ${OriginatorConversationID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const originalDarajaRequest = await findOriginalDarajaRequest(darajaRequest.requestPayload.OriginalConversationID);
		if(!originalDarajaRequest){
			logger.error(`No daraja request found for OriginatorConversationID: ${darajaRequest.requestPayload.OriginatorConversationID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const originalClientRequest = await findClientRequest(originalDarajaRequest.requestID);
		if(!originalClientRequest){
			logger.error(`No client request found for requestID: ${darajaRequest.requestID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const { callbackUrl } = originalClientRequest.requestPayload;
		const darajaResult = await saveDarajaResult(originalClientRequest, originalDarajaRequest, req.body);

		let record = {
			callbackUrl: callbackUrl,
			transactionId: originalClientRequest.requestPayload.transactionId,
			connectorId: originalClientRequest.responsePayload.connectorId,
			transactionStatus: darajaResult.status,
			mpesaTransactionId: darajaResult.mpesaTransactionId,
			additionalInfo: {
				result: req.body.Result
			}
		}

		await sendCallback(record);

		const requestID = nanoid();

		const responsePayload = {
			statusCode: "OK",
			statusCodeValue: 200
		}

		await saveClientRequest({
			requestID: requestID,
			requestPayload: req.body,
			responsePayload: responsePayload
		});

		res.status(200).json(responsePayload);
	} catch (error) {
		logger.error(error.message);
		next(error);
	}
}

module.exports = handleTxnStatusResponse;
