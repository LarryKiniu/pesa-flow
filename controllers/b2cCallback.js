const { nanoid } = require("nanoid");
const sendCallback = require("../services/sendCallback");
const logger = require("../configs/logger");
const { validateB2cCallback } = require("../validators/b2cCallback");
const ClientRequest = require("../repository/models/clientRequestModel");
const DarajaRequest = require("../repository/models/darajaRequestModel");
const DarajaResult = require("../repository/models/darajaResultModel");
const SplitResult = require("../repository/models/splitResultModel");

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

const findClientRequest = async ( requestID ) => {
	return await ClientRequest.findOne({
		"requestID": requestID
	});
}

const findSplitResult = async ( requestID ) => {
	return await SplitResult.findOne({
		"requestID": requestID
	});
}

const saveDarajaResult = async (clientRequest, darajaRequest, darajaResult) => {
	let amount = clientRequest.requestPayload.amount;
	if( darajaResult.Result.ResultParameters ) {
		const { ResultParameter } = darajaResult.Result.ResultParameters;
		const amountObject = ResultParameter.filter( obj => obj.Key === "TransactionAmount" )[0];
		amount = amountObject.Value;
	}
	const status = Number(darajaResult.Result.ResultCode) === 0 ? "SUCCESS" : "FAILED";
	let record = {
		requestID: clientRequest.requestID,
		transactionId: clientRequest.requestPayload.transactionId,
		transactionType: clientRequest.requestPayload.transactionType,
		amount: amount,
		mpesaTransactionId: darajaResult.Result.TransactionID,
		status: status,
		remarks: clientRequest.requestPayload.remarks,
		partyA: darajaRequest.requestPayload.PartyA,
		partyB: darajaRequest.requestPayload.PartyB,
		otherTransactionId: darajaResult.Result.OriginatorConversationID,
		conversationId: darajaResult.Result.ConversationID,
		callbackUrl: clientRequest.requestPayload.callbackUrl
	};

	const darajaRes = new DarajaResult(record)
	await darajaRes.save();
	return darajaRes;
}



const handleB2cResponse = async (req, res, next) => {
	req.log.info(`Processing b2c response ${JSON.stringify(req.body)}`);
	try{
		const validB2cCallback = validateB2cCallback(req.body);
		const { OriginatorConversationID, ConversationID } = req.body.Result;
		const darajaRequest = await findDarajaRequest(OriginatorConversationID, ConversationID);
		if(!darajaRequest){
			logger.error(`No daraja request found for OriginatorConversationID: ${OriginatorConversationID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const originalClientRequest = await findClientRequest(darajaRequest.requestID);
		if(!originalClientRequest){
			logger.error(`No client request found for requestID: ${darajaRequest.requestID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const { callbackUrl } = originalClientRequest.requestPayload;
		const darajaResult = await saveDarajaResult(originalClientRequest, darajaRequest, req.body);

		let splitResult;
		let splitMembers;
		if (originalClientRequest.requestPayload.split) {
			splitResult = await findSplitResult(darajaRequest.requestID);
			splitMembers = originalClientRequest.requestPayload.splitMembers.map( contact => {
				const matchingStk = splitResult.stk.find( stk => stk.phone === contact.phone );
				return {
					...contact,
					status: matchingStk.status ? matchingStk.status : "UNKNOWN"
				}
			});
		}
		let record = {
			callbackUrl: callbackUrl,
			transactionId: originalClientRequest.requestPayload.transactionId,
			connectorId: originalClientRequest.responsePayload.connectorId,
			transactionStatus: darajaResult.status,
			mpesaTransactionId: darajaResult.mpesaTransactionId,
			...(originalClientRequest.requestPayload.split && { split: true }),
			...(originalClientRequest.requestPayload.split && { splitMembers: splitMembers }),
			...(originalClientRequest.requestPayload.split && { amountExpected: splitResult.amountExpected }),
			...(originalClientRequest.requestPayload.split && { amountSettled: splitResult.amountSettled }),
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

module.exports = handleB2cResponse;
