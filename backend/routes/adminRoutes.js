const express = require("express");
const requireAuth = require("../middleware/authmiddleware");
const requireAdmin = require("../middleware/adminmiddleware");
const {
  getPendingLoans,
  approveLoan,
  declineLoan,
} = require("../controllers/adminloanController");
const { getUsers, setUserSuspension } = require("../controllers/adminUserController");

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get("/loans/pending", getPendingLoans);
router.patch("/loans/:id/approve", approveLoan);
router.patch("/loans/:id/decline", declineLoan);
router.get("/users", getUsers);
router.patch("/users/:id/suspension", setUserSuspension);

module.exports = router;
