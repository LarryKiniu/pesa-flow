const mongoose = require("mongoose");

const darajaResult = new mongoose.Schema({
	requestID: {type: String, index: true},
	transactionId: {type: String, index: true},
	transactionType: String,
	amount: Number,
	mpesaTransactionId: String,
	status: { type: String, enum: ["SUCCESS", "FAILED", "IN_ERROR", "UPLOADED"]},
	remarks: String,
	partyA: String,
	partyB: String,
	otherTransactionId: String,
	conversationId: String,
	callbackUrl: String
}, { strict: false, timestamps: true });

const DarajaResult = mongoose.model("DarajaResult", darajaResult);

module.exports = DarajaResult;
