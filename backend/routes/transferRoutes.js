const express = require("express");
const requireAuth = require("../middleware/authmiddleware");
const { transfer } = require("../controllers/transfercontroller");

const router = express.Router();

router.use(requireAuth);
router.post("/", transfer);

module.exports = router;