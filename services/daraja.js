const axios = require("axios");
const moment = require("moment-timezone");
const encryptPassword = require("./encrypt");
const logger = require("../configs/logger");

const getRequestData = (shortCode, passKey) => {
	let timestamp = moment().tz("Africa/Nairobi").format("YYYYMMDDHHmmss");
	let data = `${shortCode}${passKey}${timestamp}`;
	let buff = Buffer.from(data);
	let base64Data = buff.toString("base64");
	return {
		timestamp,
		base64Data
	}
}

const stkRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	const { timestamp, base64Data } = getRequestData(process.env.STK_SHORT_CODE, process.env.PASS_KEY);
	let record = {
		"BusinessShortCode": process.env.STK_SHORT_CODE,
		"Password": base64Data,
		"Timestamp": timestamp,
		"TransactionType": process.env.STK_TRANSACTION_TYPE,
		"Amount": amount,
		"PartyA": destination,
		"PartyB": process.env.STK_PARTYB,
		"PhoneNumber": destination,
		"CallBackURL": process.env.STK_CALLBACK_URL,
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
			CheckoutRequestID: checkoutRequestId,
			requestPayload: record,
			responsePayload: response.data
		}
	})
	.catch( error => {
		logger.error(error.message);
		throw error;
	});
}

const bbgRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let credentials = encryptPassword(process.env.BBG_MPESA_PWD, process.env.BBG_CERT_PATH);
	console.log("token", token);
	console.log("credentials", credentials);
	let record = {
		"Initiator": process.env.BBG_INITIATOR,
		"SecurityCredential": credentials,
		"CommandID": process.env.BBG_COMMAND_ID,
		"SenderIdentifierType": process.env.BBG_SENDER_IDENTIFIER_TYPE,
		"RecieverIdentifierType": process.env.BBG_RECEIVER_IDENTIFIER_TYPE,
		"Amount": amount,
		"PartyA": process.env.BBG_SHORT_CODE,
		"PartyB": destination,
		"AccountReference": accountNumber,
		"Requester": "",
		"Remarks": remarks,
		"QueueTimeOutURL": process.env.BBG_QUEUETIMEOUTURL,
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
		throw error;
	})
}

const bpbRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let credentials = encryptPassword(process.env.BPB_MPESA_PWD, process.env.BPB_CERT_PATH);
	let record = {
		"Initiator": process.env.BPB_INITIATOR,
		"SecurityCredential": credentials,
		"CommandID": process.env.BPB_COMMAND_ID,
		"SenderIdentifierType": process.env.BPB_SENDER_IDENTIFIER_TYPE,
		"RecieverIdentifierType": process.env.BPB_RECEIVER_IDENTIFIER_TYPE,
		"Amount": amount,
		"PartyA": process.env.BPB_SHORT_CODE,
		"PartyB": destination,
		"AccountReference": accountNumber,
		"Requester": "",
		"Remarks": remarks,
		"QueueTimeOutURL": process.env.BPB_QUEUETIMEOUTURL,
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
		throw error;
	})
}

const b2cRequest = (token, destination, amount, transactionId, remarks, accountNumber) => {
	let credentials = encryptPassword(process.env.B2C_MPESA_PWD, process.env.B2C_CERT_PATH);
	let record = {
		"OriginatorConversationID": transactionId,
		"InitiatorName": process.env.B2C_INITIATOR,
		"SecurityCredential": credentials,
		"CommandID": process.env.B2C_COMMAND_ID,
		"Amount": amount,
		"PartyA": process.env.B2C_SHORT_CODE,
		"PartyB": destination,
		"Remarks": remarks,
		"QueueTimeOutURL": process.env.B2C_TIMEOUT_URL,
		"ResultURL": process.env.B2C_RESULTS_URL,
		"Occassion": accountNumber
	}

	return axios({
		method: "post",
		url: process.env.B2C_REQUEST_URL,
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
		throw error;
	})
}

const transactionStatus = (token, transactionId, originalConversationId, originalTransactionType) => {
	let mpesaPwd = originalTransactionType === "B2C" ? process.env.B2C_MPESA_PWD : process.env.TXN_STATUS_MPESA_PWD;
	let initiator = originalTransactionType === "B2C" ? process.env.B2C_INITIATOR : process.env.TXN_STATUS_INITIATOR;
	let partyA = originalTransactionType === "B2C" ? process.env.B2C_SHORT_CODE : process.env.TXN_STATUS_SHORT_CODE;
	let credentials = encryptPassword(mpesaPwd, process.env.TXN_STATUS_CERT_PATH);
	let record = {
		"Initiator": initiator,
		"SecurityCredential": credentials,
		"CommandID": process.env.TXN_STATUS_COMMAND_ID,
		"TransactionID": "",
		"OriginalConversationID": originalConversationId,
		"PartyA": partyA,
		"IdentifierType": process.env.TXN_STATUS_IDENTIFIER_TYPE,
		"Remarks": "OK",
		"QueueTimeOutURL": process.env.TXN_STATUS_TIMEOUTURL,
		"ResultURL": process.env.TXN_STATUS_RESULTS_URL,
		"Occassion": "OK"
	}

	return axios({
		method: "post",
		url: process.env.TXN_STATUS_REQUEST_URL,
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
		throw error;
	})
}

module.exports = {
	stkRequest,
	stkConfirm,
	bbgRequest,
	bpbRequest,
	b2cRequest,
	transactionStatus
}
