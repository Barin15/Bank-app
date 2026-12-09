const express = require("express");
const requireAuth = require("../middleware/authmiddleware");
const { getMyAccount, deposit, withdraw } = require("../controllers/accountcontroller");
const router = express.Router();
router.use(requireAuth);
router.get("/me", getMyAccount);
router.post("/deposit", deposit);
router.post("/withdraw", withdraw);
module.exports = router;