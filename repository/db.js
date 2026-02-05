const mongoose = require("mongoose");
//const dotenv = require("@dotenvx/dotenvx");
//const path = require("path");
const logger = require("../configs/logger");

//const env = process.env.NODE_ENV || "development";
//const envPath = path.resolve(process.cwd(), `.env.${env}`);
//dotenv.config({ path: envPath });
const dbConnectionString = process.env.DB_CONNECTION_STRING;

const connectDB = async () => {
	try {
		const conn = await mongoose.connect(dbConnectionString);
		logger.info(`MongoDB connected: ${conn.connection.host}`);
	} catch (error) {
		logger.error(`Failed to connect to MongoDB with error: ${error.message}`)
	}
}

module.exports = connectDB;
