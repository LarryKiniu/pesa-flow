const Redis = require("ioredis");
//const dotenv = require("@dotenvx/dotenvx");
//const path = require("path");

//const env = process.env.NODE_ENV || "development";
//const envPath = path.resolve(process.cwd(), `.env.${env}`);
//dotenv.config({ path: envPath });
//console.log("1. REDIS_HOST", process.env.REDIS_HOST);
//

const redisConnection = new Redis(
  `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`, 
  {
    maxRetriesPerRequest: null
  }
);

/*
const redisConnection = new Redis({
	port: process.env.REDIS_PORT,
	host: process.env.REDIS_HOST,
	maxRetriesPerRequest: null
});
*/

module.exports = redisConnection;

