const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const {
  createLoanRequest,
  getLoanRequests,
} = require("../controllers/loanController");

const router = express.Router();

router.use(requireAuth);
router.get("/", getLoanRequests);
router.post("/", createLoanRequest);

module.exports = router;
