const Redis = require("ioredis");
const logger = require("./logger");

logger.info(`Connecting to Redis on host ${process.env.REDIS_HOST}`)

const redisConnection = new Redis({
	port: process.env.REDIS_PORT,
	host: process.env.REDIS_HOST,
	maxRetriesPerRequest: null
});

redisConnection.on("error", (error) => {
	logger.error(`Redis connection error: ${error.message}`);
});

module.exports = redisConnection;

