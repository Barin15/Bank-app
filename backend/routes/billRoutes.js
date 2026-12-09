const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const {
  payBill,
  getBillHistory,
} = require("../controllers/billController");

const router = express.Router();

router.use(requireAuth);
router.get("/", getBillHistory);
router.post("/pay", payBill);

module.exports = router;
