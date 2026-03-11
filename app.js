const express = require("express");
const cors = require("cors");
const pinoHttp = require("pino-http");
const { Queue } = require("bullmq");
const { createBullBoard } = require("@bull-board/api");
const { BullMQAdapter } = require("@bull-board/api/bullMQAdapter");
const { ExpressAdapter } = require("@bull-board/express");
const redisConnection = require("./configs/redis");
const logger = require("./configs/logger");
const globalErrorHandler = require("./middlewares/globalErrorHandler");
const connectDB = require("./repository/db"); 
const v1 = require("./routes/v1");

// BullMQ Queues
const b2cQueue = new Queue("b2c-queue", { connection: redisConnection });
const bbgQueue = new Queue("bbg-queue", { connection: redisConnection });
const bpbQueue = new Queue("bpb-queue", { connection: redisConnection });
const stkQueue = new Queue("stk-queue", { connection: redisConnection });
const statusQueue = new Queue("status-queue", { connection: redisConnection });
const stkStatusQueue = new Queue("stk-status-queue", { connection: redisConnection });
const callbackQueue = new Queue("callback-queue", { connection: redisConnection });
const splitTxnQueue = new Queue("split-txn-queue", { connection: redisConnection });
const splitStkRequestQueue = new Queue("split-stk-request-queue", { connection: redisConnection });
const splitStkStatusQueue = new Queue("split-stk-status-queue", { connection: redisConnection });
const splitB2mQueue = new Queue("split-b2m-queue", { connection: redisConnection });
const airtelMoneyStkQueue = new Queue("airtel-money-stk-queue", { connection: redisConnection });
const airtelMoneyB2CQueue = new Queue("airtel-money-b2c-queue", { connection: redisConnection });

// Setup bull board
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath("/admin/queues");
createBullBoard({
	queues:[ 
		new BullMQAdapter(b2cQueue),
		new BullMQAdapter(bbgQueue),
		new BullMQAdapter(bpbQueue),
		new BullMQAdapter(stkQueue),
		new BullMQAdapter(statusQueue),
		new BullMQAdapter(stkStatusQueue),
		new BullMQAdapter(callbackQueue),
		new BullMQAdapter(splitTxnQueue),
		new BullMQAdapter(splitStkRequestQueue),
		new BullMQAdapter(splitStkStatusQueue),
		new BullMQAdapter(splitB2mQueue),
		new BullMQAdapter(airtelMoneyStkQueue),
		new BullMQAdapter(airtelMoneyB2CQueue)
	],
	serverAdapter: serverAdapter
});
const app = express();
app.set('view engine', 'ejs');
const uiPath = require.resolve('@bull-board/ui/dist/index.ejs').replace(/\/index\.ejs$/, '');
app.set('views', uiPath);
connectDB().catch(error => logger.error(error.message));
app.use("/admin/queues", serverAdapter.getRouter());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(pinoHttp({ logger }));

app.get("/health", (req, res) => {
	res.status(200).json({ status: "ok" });
});

// Routes go here
app.use("/v1",v1);


app.use(globalErrorHandler);
module.exports = app;
