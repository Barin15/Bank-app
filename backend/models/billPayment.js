const mongoose = require("mongoose");

const billPaymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: ["airtime", "electricity"],
      required: true,
    },
    provider: {
      type: String,
      required: true,
      trim: true,
    },
    customerReference: {
      type: String,
      required: true,
      trim: true,
    },
    amountCents: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      default: "simulated",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BillPayment", billPaymentSchema);