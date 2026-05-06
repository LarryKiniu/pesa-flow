const axios = require("axios");
const redisConnection = require("../configs/redis");
const logger = require("../configs/logger");

const TXN_CREDS_MAP = {
	"BBG": {
		username: process.env.BBG_USERNAME,
		password: process.env.BBG_PASSWORD
	},
	"BPB": {
		username: process.env.BPB_USERNAME,
		password: process.env.BPB_PASSWORD
	},
	"STK": {
		username: process.env.STK_USERNAME,
		password: process.env.STK_PASSWORD
	},
	"STK_STATUS_CHECK": {
		username: process.env.STK_USERNAME,
		password: process.env.STK_PASSWORD
	},
	"B2C": {
		username: process.env.B2C_USERNAME,
		password: process.env.B2C_PASSWORD
	},
	"STATUS_CHECK": {
		username: process.env.BBG_USERNAME,
		password: process.env.BBG_PASSWORD
	},
	"B2C_STATUS_CHECK": {
		username: process.env.B2C_USERNAME,
		password: process.env.B2C_PASSWORD
	}
}
const getAuthToken = (transactionType) => {
	return axios({
		method: "get",
		url: process.env.DARAJA_AUTH_URL,
		auth: {
			username: TXN_CREDS_MAP[transactionType].username,
			password: TXN_CREDS_MAP[transactionType].password
		}
	}).then( response => {
		const data = response.data;
		redisConnection.set(`${transactionType}_access_token`, data.access_token, "EX", Number(data.expires_in));
		return data.access_token;
	}).catch( error => {
		logger.error(error.message);
		throw error;
	})
}

const authenticate = (transactionType) => {
	return redisConnection.get(`${transactionType}_access_token`)
	.then( result => {
		return result;
	}).then( token => {
		if(!token){
			return getAuthToken(transactionType);
		} else {
			return token;
		}
	}).then( token => {
		console.log("token", token);
		const record = {
  			"ShortCode": "7002597",
  			"ResponseType": "Completed",
  			"ConfirmationURL": "https://backend.sharedly.co/sharedly-gateway/v1/ipn/confirm",
  			"ValidationURL": "https://backend.sharedly.co/sharedly-gateway/v1/ipn/validate"
		}
		return axios({
			method: "post",
			url: "https://api.safaricom.co.ke/mpesa/c2b/v2/registerurl",
			headers: {
				"Authorization": `Bearer ${token}`,
				"Content-Type": "application/json"
			},
			data: record	
		})
	})
	.then( response => {
		console.log("registerurl response", response.data);
	})
	.catch( error => {
		console.error(error);
		logger.error(error.message);
		return getAuthToken(transactionType);
	});
}

module.exports = authenticate;
