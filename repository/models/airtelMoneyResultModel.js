const mongoose = require("mongoose");

const airtelMoneyResult = new mongoose.Schema({
	requestID: {type: String, index: true},
	transactionId: {type: String, index: true},
	transactionType: String,
	amount: Number,
	airtelMoneyTransactionId: String,
	status: { type: String, enum: ["SUCCESS", "FAILED", "IN_ERROR", "UPLOADED"]},
	remarks: String,
	callbackUrl: String
}, { strict: false, timestamps: true });

const AirtelMoneyResult = mongoose.model("AirtelMoneyResult", airtelMoneyResult);

module.exports = AirtelMoneyResult;
