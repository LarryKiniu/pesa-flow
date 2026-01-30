const express = require("express");
const transact = require("../../controllers/transact");
const stkCallback = require("../../controllers/stkCallback");
const bbgCallback = require("../../controllers/bbgCallback");
const bpbCallback = require("../../controllers/bpbCallback");
const b2cCallback = require("../../controllers/b2cCallback");

const router = express.Router();

router.post("/transaction", transact);
router.post("/stk_callback", stkCallback);
router.post("/bbg_callback", bbgCallback);
router.post("/bpb_callback", bpbCallback);
router.post("/b2c_callback", b2cCallback);

module.exports = router;
