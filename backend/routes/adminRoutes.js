const express = require("express");
const requireAuth = require("../middleware/authmiddleware");
const requireAdmin = require("../middleware/adminmiddleware");
const {
  getPendingLoans,
  approveLoan,
  declineLoan,
} = require("../controllers/adminloanController");

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get("/loans/pending", getPendingLoans);
router.patch("/loans/:id/approve", approveLoan);
router.patch("/loans/:id/decline", declineLoan);

module.exports = router;