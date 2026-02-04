const { nanoid } = require("nanoid");
const sendCallback = require("../services/sendCallback");
const logger = require("../configs/logger");
const { validateTopupCallback } = require("../validators/topupCallback");
const ClientRequest = require("../repository/models/clientRequestModel");

const saveClientRequest = async (data) => {
	const clientRequest = new ClientRequest(data);
	await clientRequest.save();
}

const handleTopupIPN = async (req, res, next) => {
	req.log.info("Processing topup response");
	try{
		const validTopupCallback = validateTopupCallback(req.body);
		const { TransID } = req.body;
		const requestID = nanoid();

		let record = {
			callbackUrl: process.env.TOPUP_IPN_URL,
			transactionId: TransID,
			connectorId: requestID,
			transactionStatus: "SUCCESS",
			mpesaTransactionId: TransID,
			additionalInfo: {
				result: req.body
			}
		}

		await sendCallback(record);

		const responsePayload = {
			ResultCode: "0",
			ResultDesc: "Accepted"
		}

		await saveClientRequest({
			requestID: requestID,
			requestPayload: req.body,
			responsePayload: responsePayload
		});

		res.status(200).json(responsePayload);
	} catch (error) {
		logger.error(error.message);
		throw error;
	}
}

module.exports = handleTopupIPN;
