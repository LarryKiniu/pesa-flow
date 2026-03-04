const express = require("express");
const transact = require("../../controllers/transact");
const stkCallback = require("../../controllers/stkCallback");
const bbgCallback = require("../../controllers/bbgCallback");
const bpbCallback = require("../../controllers/bpbCallback");
const b2cCallback = require("../../controllers/b2cCallback");
const txnStatusCallback = require("../../controllers/txnStatusCallback");
const topupCallback = require("../../controllers/topupCallback");
const airtelMoneyStkCallback = require("../../controllers/airtelMoneyStkCallback");

const router = express.Router();

router.post("/transaction", transact);
router.post("/stk_callback", stkCallback);
router.post("/bbg_results", bbgCallback);
router.post("/bpb_results", bpbCallback);
router.post("/b2c_results", b2cCallback);
router.post("/txn_status_results", txnStatusCallback);
router.post("/ipn", topupCallback);
router.post("/airtel_money_stk_callback", airtelMoneyStkCallback);

module.exports = router;
