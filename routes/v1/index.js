const express = require("express");
const transact = require("../../controllers/transact");

const router = express.Router();

router.post("/transaction", transact);

module.exports = router;
