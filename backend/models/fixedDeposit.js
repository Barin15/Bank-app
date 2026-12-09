const mongoose = require("mongoose");

const fixedDepositSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    principalCents: { type: Number, required: true },
    ratePercent: { type: Number, required: true },
    termMonths: { type: Number, required: true },
    maturityAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["locked", "claimed"],
      default: "locked",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FixedDeposit", fixedDepositSchema);