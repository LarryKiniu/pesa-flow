const mongoose = require("mongoose");

const clientRequest = new mongoose.Schema({
	requestID: String,
	requestPayload: { type: Object },
	responsePayload: { type: Object }
}, { strict: false, timestamps: true });

const ClientRequest = mongoose.model("ClientRequest", clientRequest);

module.exports = ClientRequest;
