const mongoose = require("mongoose");

const airtelMoneyRequest = new mongoose.Schema({
	requestID: String,
	transactionId: String,
	requestType: String,
	requestPayload: { type: Object },
	responsePayload: { type: Object }
}, { strict: false, timestamps: true });

const AirtelMoneyRequest = mongoose.model("AirtelMoneyRequest", airtelMoneyRequest);

module.exports = AirtelMoneyRequest;
