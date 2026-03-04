const { z } = require("zod");
const stkCallbackSchema = z.object({
	"transaction": z.object({
		"id": z.string(),
		"message": z.string(),
		"status_code": z.string(),
		"airtel_money_id": z.string()
	})
});

const validateStkCallback = ( data ) => {
	return stkCallbackSchema.parse(data);
}

module.exports = {
	validateStkCallback
}
