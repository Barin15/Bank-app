const express = require("express");
const requireAuth = require("../middleware/authmiddleware");
const {
  createLoanRequest,
  getLoanRequests,
} = require("../controllers/loancontroller");

const router = express.Router();

router.use(requireAuth);
router.get("/", getLoanRequests);
router.post("/", createLoanRequest);

module.exports = router;