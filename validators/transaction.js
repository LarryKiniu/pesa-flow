const { z } = require("zod");
const STKShortcode = process.env.STK_SHORT_CODE;
const BBGShortcode = process.env.BBG_SHORT_CODE;
const BPBShortcode = process.env.BPB_SHORT_CODE;
const B2CShortcode = process.env.B2C_SHORT_CODE;

const kenyanPhoneNumberSchema = z.string()		 
		   .min(12, { message: "receiver number must be at least 12 digits (254...)" })
		   .max(12, { message: "receiver number must be at most 12 digits (254...)" })
	           .regex(/^254(?:(?:7[0-9])|(?:1[0-1]))[0-9]{7}$/, {
			   message: "Invalid kenyan phone number. Format should be 2547xxxxxxxx or 2541xxxxxxxx"
		   });

const splitMembers = z.array(z.object({
	phone: kenyanPhoneNumberSchema,
	amount: z.coerce.number()
});

const clientTransactionRequestSchema = z.object({
	transactionId: z.string(),
	sourcePaybill: z.literal(STKShortcode).or(z.literal(BBGShortcode)).or(z.literal(BPBShortcode)).or(z.literal(B2CShortcode)),
	receiver: z.union([ z.string().min(6), kenyanPhoneNumberSchema ]),
	expectedName: z.string().nullish(),
	transactionType: z.enum(["B2C", "BBG", "BPB", "STATUS_CHECK", "STK", "STK_STATUS_CHECK", "SPLIT_B2C", "SPLIT_BBG", "SPLIT_BPB"]),
	amount: z.coerce.number(),
	callbackUrl: z.string().url(),
	remarks: z.string(),
	accountNumber: z.string(),
	splitMembers: splitMembers.nullish()
}).refine(
	(data) => {
		if(data.transactionType === "SPLIT_B2C" || data.transactionType === "SPLIT_BBG" || data.transactionType === "SPLIT_BPB"){
			return data.splitMembers && data.splitMembers.length > 0;
		}
		return true;
	},
	{
		message: "Split members are required if the transaction type is a split payment",
		path: ["splitMembers"],
	}
);

const validateClientTransactionRequest = (data) => {
	return clientTransactionRequestSchema.parse(data);
}

module.exports = {
	validateClientTransactionRequest
};

