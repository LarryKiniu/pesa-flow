const { nanoid } = require("nanoid");
const sendCallback = require("../services/sendCallback");
const logger = require("../configs/logger");
const { validateTopupCallback } = require("../validators/topupCallback");
const ClientRequest = require("../repository/models/clientRequestModel");

const saveClientRequest = async (data) => {
	const clientRequest = new ClientRequest(data);
	await clientRequest.save();
}

const validatePhoneNumber = (number) => {
	// Regex to check valid phone number.
	const kePhoneRegex = /^(?:\+254|254|0)?([71]\d{8})$/;
	console.log("validate phone: ", number, kePhoneRegex.test(number))
    	return kePhoneRegex.test(number);
}

const handleTopupIPN = async (req, res, next) => {
	req.log.info("Processing M-Pesa IPN");
	try{
		const validTopupCallback = validateTopupCallback(req.body);
		const { TransID, TransAmount, BillRefNumber, MSISDN, FirstName, MiddleName, LastName } = req.body;
		const requestID = nanoid();
		const phoneNumber = `254${BillRefNumber.slice(-9)}`;

		let record = {
			callbackUrl: process.env.TOPUP_IPN_URL,
			transactionId: TransID,
			connectorId: requestID,
			transactionStatus: "SUCCESS",
			mpesaTransactionId: TransID,
			additionalInfo: {
				TransID: TransID,
				TransAmount: TransAmount,
				BillRefNumber: phoneNumber,
				MSISDN: MSISDN,
				FirstName: FirstName,
				MiddleName: MiddleName,
				LastName: LastName
			}
		}	

		if(validatePhoneNumber(phoneNumber)){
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
		} else {
			req.log.info(`IPN error: Invalid phone number ${phoneNumber}`);
			res.status(200).json({
				ResultCode: "C2B00012",
				ResultDesc: "Rejected"
			});
		}
	} catch (error) {
		req.log.error(error.message);
		next(error);
	}
}

module.exports = handleTopupIPN;
