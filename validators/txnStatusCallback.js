const { z } = require("zod");
const resultParameterSchema = z.object({
	"Key": z.string(),
	"Value": z.any()
});
const txnStatusCallbackSchema = z.object({
	"Result": z.object({
		"ResultType": z.coerce.number(),
		"ResultCode": z.coerce.number(),
		"ResultDesc": z.string(),
		"OriginatorConversationID": z.string(),
		"ConversationID": z.string(),
		"TransactionID": z.string(),
		"ResultParameters": z.object({
			"ResultParameter":z.union([resultParameterSchema, z.array(resultParameterSchema)])
		}).optional(),
		"ReferenceData": z.object({
			"ReferenceItem": z.union([resultParameterSchema, z.array(resultParameterSchema)])
		})
	})
});

const validateTxnStatusCallback = ( data ) => {
	return txnStatusCallbackSchema.parse(data);
}

module.exports = {
	validateTxnStatusCallback
}
