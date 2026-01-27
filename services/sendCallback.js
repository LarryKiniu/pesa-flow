const { Queue } = require("bullmq");
const redisConnection = require("../configs/redis");

const callbackQueue = new Queue("callback-queue", { connection: redisConnection });

const sendCallback = async (data) => {
	await callbackQueue.add("send-callback",
		data,
		{
			attempts: 3,
			backoff: {
				type: "exponential",
				delay: 10000
			}
		}
	);
}

module.exports = sendCallback;
