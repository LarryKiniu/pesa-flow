
const { z } = require("zod");
const resultParameterSchema = z.object({
	"Key": z.string(),
	"Value": z.any()
});
const bbgCallbackSchema = z.object({
	"Result": z.object({
		"ResultType": z.coerce.number(),
		"ResultCode": z.coerce.number(),
		"ResultDesc": z.string(),
		"OriginatorConversationID": z.string(),
		"ConversationID": z.string(),
		"TransactionID": z.string(),
		"ResultParameters": z.object({
			"ResultParameter":z.union([resultParameterSchema, z.array(resultParameterSchema)])
		}),
		"ReferenceData": z.object({
			"ReferenceItem": z.union([resultParameterSchema, z.array(resultParameterSchema)])
		})
	})
});

const validateBbgCallback = ( data ) => {
	return bbgCallbackSchema.parse(data);
}

module.exports = {
	validateBbgCallback
}
