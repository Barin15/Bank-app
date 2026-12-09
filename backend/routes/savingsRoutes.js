const express = require("express");
const requireAuth = require("../middleware/authmiddleware");
const savingsController = require("../controllers/savingscontroller");

const router = express.Router();

router.get("/rates", savingsController.getRates);

router.use(requireAuth);

router.get("/", savingsController.getSavings);
router.post("/deposit", savingsController.depositToSavings);
router.post("/withdraw", savingsController.withdrawFromSavings);
router.post("/fixed-deposits", savingsController.createFixedDeposit);
router.get("/fixed-deposits", savingsController.getFixedDeposits);
router.post(
  "/fixed-deposits/:id/claim",
  savingsController.claimFixedDeposit
);

module.exports = router;