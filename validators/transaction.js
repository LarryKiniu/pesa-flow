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
})
);

const clientTransactionRequestSchema = z.object({
	transactionId: z.string(),
	sourcePaybill: z.string(), //z.literal(STKShortcode).or(z.literal(BBGShortcode)).or(z.literal(BPBShortcode)).or(z.literal(B2CShortcode)),
	receiver: z.union([ z.string().min(6), kenyanPhoneNumberSchema ]),
	expectedName: z.string().nullish(),
	transactionType: z.enum(["B2C", "BBG", "BPB", "STATUS_CHECK", "STK", "STK_STATUS_CHECK"]),
	amount: z.coerce.number(),
	callbackUrl: z.string().url().refine(url => {
		try {
			const parsed = new URL(url);
			if(parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
			const hostname = parsed.hostname;
			if(hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0") return false;
			if(hostname.startsWith("10.") || hostname.startsWith("192.168.") || hostname.startsWith("169.")) return false;
			if (/^172\.(1[6-9]|2\d|3[01])\./.test(hostname)) return false;
			return true;
		} catch { return false; }
	},{ message: "callback url must not point to a private ip or internal network address" }),
	remarks: z.string(),
	accountNumber: z.string(),
	split: z.boolean().optional(),
	splitMembers: splitMembers.nullish()
}).refine(
	(data) => {
		if(data.split === true){
			return data.splitMembers && data.splitMembers.length > 0;
		}
		return true;
	},
	{
		message: "Split members are required if the transaction type is a split payment",
		path: ["splitMembers"],
	}
).refine(
	(data) => {
		if(data.split === true && data.splitMembers && data.splitMembers.length > 0){
			const total = data.splitMembers.reduce((sum, m) => sum + m.amount, 0);
			return total <= data.amount;
		}
		return true;
	},
	{
		message: "Sum of split member amounts must not exceed the total transaction amount",
		path: ["splitMembers"],
	}
);

const validateClientTransactionRequest = (data) => {
	return clientTransactionRequestSchema.parse(data);
}

module.exports = {
	validateClientTransactionRequest
};

