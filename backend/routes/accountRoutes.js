const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const { getMyAccount, deposit, withdraw } = require("../controllers/accountController");
const router = express.Router();
router.use(requireAuth);
router.get("/me", getMyAccount);
router.post("/deposit", deposit);
router.post("/withdraw", withdraw);
module.exports = router;
