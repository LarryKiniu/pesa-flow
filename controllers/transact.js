const { nanoid } = require("nanoid");
const { validateClientTransactionRequest } = require("../validators/transaction");
const { executeTransaction } = require("../services/transaction");


const transact = async (req, res, next) => {
	req.log.info("Initiating a transaction");
	
	try {
		// Call the necessary services
		const validTransaction = validateClientTransactionRequest(req.body);
		// Save the client request
		const requestID = nanoid();
		const { transactionId, ...rest } = validTransaction;
		const clientResponse = await executeTransaction({
			requestID,
			transactionId,
			requestPayload: rest
		});
		res.status(200).json(clientResponse);
		req.log.info(`Transaction with connectorID ${requestID} initated successfully`);
	} catch (error){
		req.log.error(`Error initiating transaction: ${error.message}`);
		next(error)
	}
}

module.exports = transact;
