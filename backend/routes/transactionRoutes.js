const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const { getTransactions } = require("../controllers/transactionController");

const router = express.Router();

router.use(requireAuth);
router.get("/", getTransactions);

module.exports = router;
