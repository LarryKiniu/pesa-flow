const express = require("ultimate-express");
const cors = require("cors");
const pinoHttp = require("pino-http");
const logger = require("./configs/logger");
const globalErrorHandler = require("./middlewares/globalErrorHandler");
const connectDB = require("./repository/db"); 
const v1 = require("./routes/v1");

const app = express();
connectDB().catch(error => logger.error(error.message));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(pinoHttp({ logger }));

// Routes go here
app.use("/v1",v1);


app.use(globalErrorHandler);
module.exports = app;
