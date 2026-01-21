const mongoose = require("mongoose");

const darajaRequest = new mongoose.Schema({
	requestID: String,
	transactionId: String,
	requestType: String,
	requestPayload: { type: Object },
	responsePayload: { type: Object }
}, { strict: false, timestamps: true });

const DarajaRequest = mongoose.model("DarajaRequest", darajaRequest);

module.exports = DarajaRequest;
