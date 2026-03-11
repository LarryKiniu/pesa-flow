const { nanoid } = require("nanoid");
const sendCallback = require("../services/sendCallback");
const logger = require("../configs/logger");
const { validateStkCallback } = require("../validators/stkCallback");
const ClientRequest = require("../repository/models/clientRequestModel");
const DarajaRequest = require("../repository/models/darajaRequestModel");
const DarajaResult = require("../repository/models/darajaResultModel");

const saveClientRequest = async (data) => {
	const clientRequest = new ClientRequest(data);
	await clientRequest.save();
}

const findDarajaRequest = async ( MerchantRequestID, CheckoutRequestID ) => {
	return await DarajaRequest.findOne({
		"responsePayload.MerchantRequestID": MerchantRequestID,
		"responsePayload.CheckoutRequestID": CheckoutRequestID
	});
}

const findClientRequest = async ( requestID ) => {
	return await ClientRequest.findOne({
		"requestID": requestID
	});
}

const saveDarajaResult = async (clientRequest, darajaRequest, darajaResult) => {
	const callbackMetadata = darajaResult.Body.stkCallback.CallbackMetadata;
	const status = darajaResult.Body.stkCallback.ResultCode === 0 ? "SUCCESS" : "FAILED";
	let amount = clientRequest.requestPayload.amount;
	let mpesaTransactionId = "";
	if(callbackMetadata && callbackMetadata.Item){
		const { Item } = callbackMetadata;
		const amountObject = Item.find( obj => obj.Name === "Amount" );
		const mpesaRefObject = Item.find( obj => obj.Name === "MpesaReceiptNumber" );
		if(amountObject) amount = amountObject.Value;
		if(mpesaRefObject) mpesaTransactionId = mpesaRefObject.Value;
	}
	let record = {
		requestID: clientRequest.requestID,
		transactionId: clientRequest.requestPayload.transactionId,
		transactionType: clientRequest.requestPayload.transactionType,
		amount: amountObject.Value,
		mpesaTransactionId: mpesaRefObject.Value,
		status: status,
		remarks: clientRequest.requestPayload.remarks,
		partyA: darajaRequest.requestPayload.PartyA,
		partyB: darajaRequest.requestPayload.PartyB,
		otherTransactionId: darajaRequest.responsePayload.MerchantRequestID,
		conversationId: darajaResult.Body.stkCallback.CheckoutRequestID,
		callbackUrl: clientRequest.requestPayload.callbackUrl
	};

	const darajaRes = new DarajaResult(record)
	await darajaRes.save();
	return darajaRes;
}



const handleStkResponse = async (req, res, next) => {
	req.log.info("Processing stk response");
	try{
		const validStkCallback = validateStkCallback(req.body);
		const { MerchantRequestID, CheckoutRequestID } = req.body.Body.stkCallback;
		const darajaRequest = await findDarajaRequest(MerchantRequestID, CheckoutRequestID);
		if(!darajaRequest){
			logger.error(`No daraja request found for MerchantRequestID: ${MerchantRequestID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const originalClientRequest = await findClientRequest(darajaRequest.requestID);
		if(!originalClientRequest){
			logger.error(`No client request found for requestID: ${darajaRequest.requestID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const { callbackUrl } = originalClientRequest.requestPayload;
		const darajaResult = await saveDarajaResult(originalClientRequest, darajaRequest, req.body);

		let record = {
			callbackUrl: callbackUrl,
			transactionId: originalClientRequest.requestPayload.transactionId,
			connectorId: originalClientRequest.responsePayload.connectorId,
			transactionStatus: darajaResult.status,
			mpesaTransactionId: darajaResult.mpesaTransactionId,
			additionalInfo: {
				result: req.body.Body.stkCallback.CallbackMetadata
			}
		}

		if(!originalClientRequest.requestPayload.split){
			await sendCallback(record);
		}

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

module.exports = handleStkResponse;
