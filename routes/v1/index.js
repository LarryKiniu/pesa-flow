const express = require("express");
const validateCallbackSource = require("../../middlewares/validateCallbackSource");
const transact = require("../../controllers/transact");
const stkCallback = require("../../controllers/stkCallback");
const bbgCallback = require("../../controllers/bbgCallback");
const bpbCallback = require("../../controllers/bpbCallback");
const b2cCallback = require("../../controllers/b2cCallback");
const txnStatusCallback = require("../../controllers/txnStatusCallback");
const topupCallback = require("../../controllers/topupCallback");
const airtelMoneyStkCallback = require("../../controllers/airtelMoneyStkCallback");
const transactionStatus = require("../../controllers/transactionStatus");
const accountVerification = require("../../controllers/accountVerification");

const router = express.Router();

router.post("/transaction", transact);
router.post("/stk_callback",validateCallbackSource, stkCallback);
router.post("/bbg_results",validateCallbackSource, bbgCallback);
router.post("/bpb_results", validateCallbackSource, bpbCallback);
router.post("/b2c_results", validateCallbackSource, b2cCallback);
router.post("/txn_status_results", validateCallbackSource, txnStatusCallback);
router.post("/ipn",validateCallbackSource, topupCallback);
router.post("/account_verification", validateCallbackSource, accountVerification);
router.post("/airtel_money_stk_callback",validateCallbackSource, airtelMoneyStkCallback);
router.get("/transaction", transactionStatus);

module.exports = router;
