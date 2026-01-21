const axios = require("axios");
const moment = require("moment-timezone");
const encryptPassword = require("./encrypt");
const logger = require("../configs/logger");

const getRequestData = (shortCode, passKey) => {
	let timestamp = moment().format("YYYYMMDDHHMMSS");
	let data = `${shortCode}${passKey}${timestamp}`;
	let buff = Buffer.from(data);
	let base64Data = buff.toString("base64");
	return {
		timestamp,
		base64Data
	}
}

const stkRequest = (token, amount, phone, transactionId, remarks, accountNumber) => {
	const { timestamp, base64Data } = getRequestData(process.env.STK_SHORT_CODE, process.env.PASS_KEY);
	let record = {
		"BusinessShortCode": process.env.STK_SHORT_CODE,
		"Password": base64Data,
		"Timestamp": timestamp,
		"TransactionType": "CustomerPaybillOnline",
		"Amount": amount,
		"PartyA": phone,
		"PartB": process.env.STK_PARTYB,
		"PhoneNumber": phone,
		"CallbackURL": process.env.STK_CALLBACK_URL,
		"AccountReference": accountNumber,
		"TransactionDesc": remarks
	}

	return axios({
		method: "post",
		url: process.env.STK_PUSH_URL,
		headers: {
			"Authorization": `Bearer ${token}`,
			"Content-Type": "application/json"
		},
		data: record
	})
	.then( response => {
		return {
			transactionId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error.message)
	});
}

const stkConfirm = (token, checkoutRequestId) => {
	const { timestamp, base64Data } = getRequestData(process.env.STK_SHORT_CODE, process.env.PASS_KEY);
	let record = {
		"BusinessShortCode": process.env.STK_SHORT_CODE,
		"Password": base64Data,
		"Timestamp": timestamp,
		"CheckoutRequestID": checkoutRequestId
	}

	return axios({
		method: "post",
		url: process.env.STK_PUSH_QUERY_URL,
		headers: {
			"Authorization": `Bearer ${token}`,
			"Content-Type": "application/json"
		},
		data: record
	})
	.then( response => {
		return {
			checkoutRequestId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error.message);
	});
}

const bbgRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let credentials = encryptPassword(process.env.BBG_MPESA_PWD, process.env.BBG_CERT_PATH);
	let record = {
		"Initiator": process.env.BBG_INITIATOR,
		"SecurityCredential": credentials,
		"CommandID": "BusinessBuyGoods",
		"SenderIdentifierType": "4",
		"ReceiverIdentifierType": "2",
		"Amount": amount,
		"PartyA":, process.BBG_SHORT_CODE,
		"PartyB": destination,
		"AccountReference": accountNumber,
		"Requester": "",
		"Remarks": remarks,
		"QueueTimeoutURL": process.env.BBG_QueueTimeoutURL,
		"ResultURL": process.env.BBG_RESULTS_URL
	}

	return axios({
		method: "post",
		url: process.env.BBG_REQUEST_URL,
		headers: {
			"Authorization": `Bearer ${token}`,
			"Content-Type": "application/json"
		},
		data: record
	})
	.then( response => {
		return {
			transactionId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error.message);
	})
}

const bpbRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let credentials = encryptPassword(process.env.BPB_MPESA_PWD, process.env.BPB_CERT_PATH);
	let record = {
		"Initiator": process.env.BPB_INITIATOR,
		"SecurityCredential": credentials,
		"CommandID": "BusinessPayBill",
		"SenderIdentifierType": "4",
		"ReceiverIdentifierType": "4",
		"Amount": amount,
		"PartyA":, process.BPB_SHORT_CODE,
		"PartyB": destination,
		"AccountReference": accountNumber,
		"Requester": "",
		"Remarks": remarks,
		"QueueTimeoutURL": process.env.BPBQueueTimeoutURL,
		"ResultURL": process.env.BPB_RESULTS_URL
	}

	return axios({
		method: "post",
		url: process.env.BPB_REQUEST_URL,
		headers: {
			"Authorization": `Bearer ${token}`,
			"Content-Type": "application/json"
		},
		data: record
	})
	.then( response => {
		return {
			transactionId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error.message);
	})
}

const b2cRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let credentials = encryptPassword(process.env.B2C_MPESA_PWD, process.env.B2C_CERT_PATH);
	let record = {
		"OriginatorConversationID": transactioId,
		"Initiator": process.env.B2C_INITIATOR,
		"SecurityCredential": credentials,
		"CommandID": "BusinessPayment",
		"Amount": amount,
		"PartyA": process.env.B2C_SHORT_CODE,
		"PartyB": destination,
		"Remarks": remarks,
		"QueueTimeoutURL": process.env.B2C_TIMEOUT_URL,
		"ResultURL": process.env.B2C_RESULTS_URL,
		"Occassion": accountNumber
	}

	return axios({
		method: "post",
		url: process.env.B2C_REQUEST_URL,
		headers: {
			"Authorization": `Bearer ${token}`,
			"Content-Type": "application/json"
		}
		data: record
	})
	.then( response => {
		return {
			transactionId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error.message);
	})
}

module.exports = {
	stkRequest,
	stkConfirm,
	bbgRequest,
	bpbRequest,
	b2cRequest
}
