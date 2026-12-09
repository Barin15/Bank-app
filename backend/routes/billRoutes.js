const express = require("express");
const requireAuth = require("../middleware/authmiddleware");
const {
  payBill,
  getBillHistory,
} = require("../controllers/billcontroller");

const router = express.Router();

router.use(requireAuth);
router.get("/", getBillHistory);
router.post("/pay", payBill);

module.exports = router;