const { z } = require("zod");
const itemSchema = z.object({
	"Name": z.string(),
	"Value": z.any()
});
const stkCallbackSchema = z.object({
	"Body": z.object({
		"stkCallback": z.object({
			"MerchantRequestID": z.string(),
			"CheckoutRequestID": z.string(),
			"ResultCode": z.coerce.number(),
			"ResultDesc": z.string(),
			"CallbackMetadata":z.object({
				"Item": z.array(itemSchema)
			}).optional()
		})
	})
});

const validateStkCallback = ( data ) => {
	return stkCallbackSchema.parse(data);
}

module.exports = {
	validateStkCallback
}
