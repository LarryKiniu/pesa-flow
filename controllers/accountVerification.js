const { nanoid } = require("nanoid");
const axios = require("axios");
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

const handleAccountVerification = async (req, res, next) => {
	req.log.info("Processing IPN Account Verification");
	try{
		const validTopupCallback = validateTopupCallback(req.body);
		const { BillRefNumber } = req.body;
		const requestID = nanoid();
		const phoneNumber = `254${BillRefNumber.slice(-9)}`;
		const data = {
			phoneNumber: phoneNumber
		}
		console.log(process.env.ACCOUNT_VERIFICATION_URL);

		const response = await axios.post(process.env.ACCOUNT_VERIFICATION_URL, data);

		if(response && response.data && response.data.exists){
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
			req.log.info(`IPN Account Verfication error: Invalid phone number ${phoneNumber}`);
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

module.exports = handleAccountVerification;

