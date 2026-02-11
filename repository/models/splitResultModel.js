const mongoose = require("mongoose");

const splitResult = new mongoose.Schema({
	requestID: String,
	transactionId: String,
	destination: String,
	amountExpected: String,
	amountSettled: Number,
	stk: Array,
	b2mResponse: { type: Object }
}, { strict: false, timestamps: true });

const SplitResult = mongoose.model("SplitResult", splitResult);

module.exports = SplitResult;
