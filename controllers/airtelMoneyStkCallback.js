const { nanoid } = require("nanoid");
const sendCallback = require("../services/sendCallback");
const logger = require("../configs/logger");
const { validateStkCallback } = require("../validators/airtelMoneyStkCallback");
const ClientRequest = require("../repository/models/clientRequestModel");
const AirtelMoneyRequest = require("../repository/models/airtelMoneyRequestModel");
const AirtelMoneyResult = require("../repository/models/airtelMoneyResultModel");

const saveClientRequest = async (data) => {
	const clientRequest = new ClientRequest(data);
	await clientRequest.save();
}

const findAirtelMoneyRequest = async ( id ) => {
	return await AirtelMoneyRequest.findOne({
		"responsePayload.data.transaction.id": id
	});
}

const findClientRequest = async ( requestID ) => {
	return await ClientRequest.findOne({
		"requestID": requestID
	});
}

const saveAirtelMoneyResult = async (clientRequest, airtelMoneyRequest, airtelMoneyResult) => {
	const status = airtelMoneyResult.transaction.status_code === "TS" ? "SUCCESS" : "FAILED";
	let record = {
		requestID: clientRequest.requestID,
		transactionId: clientRequest.requestPayload.transactionId,
		transactionType: clientRequest.requestPayload.transactionType,
		amount: airtelMoneyRequest.requestPayload.transaction.amount,
		airtelMoneyTransactionId: airtelMoneyResult.transaction.airtel_money_id,
		status: status,
		remarks: clientRequest.requestPayload.remarks,
		callbackUrl: clientRequest.requestPayload.callbackUrl
	};

	const airtelMoneyRes = new AirtelMoneyResult(record)
	await airtelMoneyRes.save();
	return airtelMoneyRes;
}



const handleStkResponse = async (req, res, next) => {
	req.log.info("Processing airtel money stk response");
	console.log(JSON.stringify(req.body, null, 2));
	try{
		const validStkCallback = validateStkCallback(req.body);
		const { id, message, status_code, airtel_money_id } = req.body;
		const airtelMoneyRequest = await findAirtelMoneyRequest(id);
		if(!airtelMoneyRequest){
			logger.error(`No Airtel Money request found for id: ${id}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const originalClientRequest = await findClientRequest(airtelMoneyRequest.requestID);
		if(!originalClientRequest){
			logger.error(`No client request found for requestID: ${airtelMoneyRequest.requestID}`);
			return res.status(200).json({ statusCode: "OK", statusCodeValue: 200 });
		}
		const { callbackUrl } = originalClientRequest.requestPayload;
		const airtelMoneyResult = await saveAirtelMoneyResult(originalClientRequest, airtelMoneyRequest, req.body);

		let record = {
			callbackUrl: callbackUrl,
			transactionId: originalClientRequest.requestPayload.transactionId,
			connectorId: originalClientRequest.responsePayload.connectorId,
			transactionStatus: airtelMoneyResult.status,
			airtelMoneyTransactionId: airtel_money_id,
			additionalInfo: req.body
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
