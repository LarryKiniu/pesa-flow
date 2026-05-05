const { nanoid } = require("nanoid");
const axios = require("axios");
const logger = require("../configs/logger");

const getAccount = async (phoneNumber) => {
	const body = {
		phonenumber: phoneNumber
	}
	const requestID = nanoid();
	try {
		console.log("verification url", process.env.TOPUP_IPN_VALIDATION_URL);
		const response = await axios.post(process.env.TOPUP_IPN_VALIDATION_URL, body, {
			headers: {
			"deviceId": requestID,
			"deviceType": `MPESA_GATEWAY`,
			"Content-Type": "application/json"
		}
		});
		console.log("account verification result", response.data);
		return response.data;
	} catch (error) {
		logger.error(`Unable to validate phoneNumber: ${phoneNumber}. Error: ${error.message}`);
		return null;
	}
}

const validateAccount = (account) => {
	return account.exists && account.kyc_level === "KYC_LEVEL_2" && !account.frozen && !account.banned;
}

const handleValidateTopupCallback = async (req,res) => {
	logger.info(`Validating topup ipn`);
	const { BillRefNumber } = req.body;

	const account = await getAccount(BillRefNumber);
	if( validateAccount(account)){
		const response = {
			ResultCode: "0",
			ResultDesc: "Accepted"
		}

		return res.status(200).json(response);
	} else {
		const response = {
			ResultCode: "C2B0012",
			ResultDesc: "Rejected"
		}
		return res.status(200).json(response);
	}
}

module.exports = handleValidateTopupCallback;
