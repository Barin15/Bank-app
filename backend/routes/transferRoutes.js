const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const { transfer } = require("../controllers/transferController");

const router = express.Router();

router.use(requireAuth);
router.post("/", transfer);

module.exports = router;
