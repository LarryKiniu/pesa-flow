const { FlowProducer } = require("bullmq");
const redisConnection = require("../configs/redis");

const createJobs = (body) => {
	const { requestID, transactionId, requestPayload } = body;

	const stkRequests = requestPayload.splitMembers.map( contact => {
		return {
			name: "split-stk-request",
			data: {
				amount: contact.amount,
				phone: contact.phone,
				transactionId: transactionId,
				requestID: requestID,
				attempts: 0,
				totalAmount: requestPayload.amount
			},
			queueName: "split-stk-request-queue"
		}
	});

	const stkConfirmations = {
		name: "split-stk-status",
		data: { transactionId: transactionId, requestID: requestID },
		queueName: "split-stk-status-queue",
		children: stkRequests,
		opts: { delay: 30000 }
	};

	const b2mRequests = {
		name: "split-b2m-request",
		data: { step: "initial", ...body },
		queueName: "split-b2m-queue",
		children: [ stkConfirmations ]
	}

	return b2mRequests;
}

const createFlow = (body, b2mRequests) => {
	const flowProducer = new FlowProducer({ connection: redisConnection });
	flowProducer.add({
		name: "split-txn",
		queueName: "split-txn-queue",
		children: [ b2mRequests ],
		data: body
	});
}

module.exports = {
	createJobs,
	createFlow
}
