const mongoose = require("mongoose");

const airtelMoneyRequest = new mongoose.Schema({
	requestID: {type: String, index: true},
	transactionId: {type: String, index: true},
	requestType: String,
	requestPayload: { type: Object },
	responsePayload: { type: Object }
}, { strict: false, timestamps: true });

const AirtelMoneyRequest = mongoose.model("AirtelMoneyRequest", airtelMoneyRequest);

module.exports = AirtelMoneyRequest;
