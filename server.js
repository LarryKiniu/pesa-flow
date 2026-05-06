//const dotenv = require("@dotenvx/dotenvx");
const path = require("path");
const app = require("./app");
const logger = require("./configs/logger");

//const env = process.env.NODE_ENV || "development";
//const envPath = path.resolve(process.cwd(), `.env.${env}`);
//dotenv.config({ path: envPath });

const port = process.env.SERVER_PORT || 3008;

app.listen(port, () => {
	logger.info(`Mpesa-Gateway server started on port ${port}`);
});
