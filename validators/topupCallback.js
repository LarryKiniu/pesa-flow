const { z } = require("zod");

const topupCallbackSchema = z.object({
	"TransactionType": z.string(),
	"TransID": z.string(),
	"TransTime": z.string(),
	"TransAmount": z.coerce.number(),
	"BusinessShortCode": z.string(),
	"BillRefNumber": z.string(),
	"InvoiceNumber": z.string(),
	"OrgAccountBalance": z.string(),
	"ThirdPartyTransID": z.string(),
	"MSISDN": z.string(),
	"FirstName": z.string(),
	"MiddleName": z.string(),
	"LastName": z.string()
});

const validateTopupCallback = ( data ) => {
	return topupCallbackSchema.parse(data);
}

module.exports = {
	validateTopupCallback
}
