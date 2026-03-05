
const axios = require("axios");
const https = require("https");
const redisConnection = require("../../configs/redis");
const logger = require("../../configs/logger");

const getAuthToken = () => {
	return axios({
		method: "post",
		url: process.env.AIRTEL_AUTH_URL,
		headers: {
			'Content-Type': 'application/json',
			'Accept': '*/*'
		},
		data: {
			client_id: process.env.AIRTEL_CLIENT_ID,
			client_secret: process.env.AIRTEL_CLIENT_SECRET,
			grant_type: 'client_credentials'
		},
		httpsAgent: new https.Agent({
			rejectUnauthhorized: false
		})

	}).then( response => {
		const data = response.data;
		console.log("authorization response: ", response.data);
		redisConnection.set(`airtel_access_token`, data.access_token, "EX", Number(data.expires_in));
		return data.access_token;
	}).catch( error => {
		logger.error(error.message);
	})
}

const authenticate = () => {
	return redisConnection.get(`airtel_access_token`)
	.then( result => {
		console.log("airtel access token", result);
		return result;
	}).then( token => {
		if(!token){
			return getAuthToken();
		} else {
			return token;
		}
	}).catch( error => {
		logger.error(error.message);
		return getAuthToken();
	});
}

module.exports = authenticate;
