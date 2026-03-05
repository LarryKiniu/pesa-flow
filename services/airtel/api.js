const axios = require("axios");
const https = require("https");
const encryptPassword = require("./encrypt");
const logger = require("../../configs/logger");

const stkRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let record = {
		"reference": remarks,
		"subscriber": {
			"country": "KE",
			"currency": "KES",
			"msisdn": destination.replace(/^254/, '')
		},
		"transaction": {
			"amount": amount,
			"country": "KE",
			"currency": "KES",
			"id": transactionId
		}
	}

	return axios({
		method: "post",
		url: process.env.AIRTEL_USSD_PUSH_URL,
		headers: {
			"Authorization": `Bearer ${token}`,
			"Content-Type": "application/json",
			"Accept": "*/*",
			"X-Country": "KE",
			"X-Currency": "KES"
		},
		data: record,
		httpsAgent: new https.Agent({
			rejectUnauthorized: false
		})
	})
	.then( (response) => {
		return {
			transactionId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error);
		throw error;
	});
}


const b2cRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let credentials = encryptPassword(process.env.AIRTEL_PIN, process.env.AIRTEL_PUBLIC_KEY);
	console.log("pin", process.env.AIRTEL_PIN);
	console.log("key", process.env.AIRTEL_PUBLIC_KEY);
	console.log("creds", credentials);
	let record = {
		"reference": remarks,
		"pin": credentials,
		"payee": {
			"currency": "KES",
			"msisdn": destination.replace(/^254/, '')
		},
		"transaction": {
			"amount": Number(amount),
			"id": transactionId,
			"type": "B2C"
		}
	}

	return axios({
		method: "post",
		url: process.env.AIRTEL_DISBURSEMENT_URL,
		headers: {
			"Authorization": `Bearer ${token}`,
			"Content-Type": "application/json",
			"Accept": "*/*",
			"X-Country": "KE",
			"X-Currency": "KES"
		},
		data: record,
		httpsAgent: new https.Agent({
			rejectUnauthorized: false
		})
	})
	.then( (response) => {
		return {
			transactionId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error);
		throw error;
	});
}

module.exports = {
	stkRequest,
	b2cRequest
}
