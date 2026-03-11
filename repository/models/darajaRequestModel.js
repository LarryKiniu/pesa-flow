const mongoose = require("mongoose");

const darajaRequest = new mongoose.Schema({
	requestID: {type: String, index: true},
	transactionId: {type: String, index: true},
	requestType: {type: String, index: true},
	requestPayload: { type: Object },
	responsePayload: { type: Object }
}, { strict: false, timestamps: true });

darajaRequest.index({ "responsePayload.MerchantRequestID": 1, "responsePayload.CheckoutRequestID": 1 });
darajaRequest.index({ "responsePayload.OriginatorConversationID": 1, "responsePayload.ConversationID": 1 });
const DarajaRequest = mongoose.model("DarajaRequest", darajaRequest);

module.exports = DarajaRequest;
