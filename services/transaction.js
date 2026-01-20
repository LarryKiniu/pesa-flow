
const ClientRequest = require("../repository/models/clientRequestModel");

const saveClientRequest = async (data) => {
	const clientRequest = new ClientRequest(data);
	await clientRequest.save();
}

const executeTransaction = async (data) => {
	const {requestID, transactionId, requestPayload } = data;
	try {
		
		const responsePayload = {
			transactionId,
			connectorId: requestID,
			responseCode: "2001",
			responseDescription: "Your service request is accepted successfully.",
			statusCode: "OK",
			statusCodeValue: 200
		}
		await saveClientRequest({
			requestID,
			requestPayload: { transactionId, ...requestPayload },
			responsePayload
		});

		return responsePayload;
	} catch (err) {
		throw err;
	}
}

module.exports = {
	executeTransaction
}
