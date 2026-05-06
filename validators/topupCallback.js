const { z } = require("zod");

const topupCallbackSchema = z.object({
	"TransactionType": z.string(),
	"TransID": z.string(),
	"TransTime": z.string(),
	"TransAmount": z.coerce.number(),
	"BusinessShortCode": z.string(),
	"BillRefNumber": z.string(),
	"InvoiceNumber": z.string().optional(),
	"OrgAccountBalance": z.string().optional(),
	"ThirdPartyTransID": z.string().optional(),
	"MSISDN": z.string(),
	"FirstName": z.string().optional(),
	"MiddleName": z.string().optional(),
	"LastName": z.string().optional()
});

const validateTopupCallback = ( data ) => {
	return topupCallbackSchema.parse(data);
}

module.exports = {
	validateTopupCallback
}
