const User = require("../models/user");
const Transaction = require("../models/transaction");
const BillPayment = require("../models/billPayment");

function amountToCents(value) {
  if (typeof value !== "number" && typeof value !== "string") {
    return null;
  }

  const text = String(value).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const [whole, fraction = ""] = text.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));

  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

async function payBill(req, res) {
  const { category, provider, customerReference } = req.body;
  const amountCents = amountToCents(req.body.amount);

  if (category === "betting") {
    return res.status(403).json({
      message: "Betting payments are disabled in this demo.",
    });
  }

  if (!["airtime", "electricity"].includes(category)) {
    return res.status(400).json({
      message: "Choose airtime or electricity.",
    });
  }

  if (
    typeof provider !== "string" ||
    !provider.trim() ||
    typeof customerReference !== "string" ||
    !customerReference.trim() ||
    amountCents === null
  ) {
    return res.status(400).json({
      message: "Enter a provider, customer reference, and positive amount.",
    });
  }

  const user = await User.findOneAndUpdate(
    {
      _id: req.userId,
      balanceCents: { $gte: amountCents },
    },
    { $inc: { balanceCents: -amountCents } },
    { new: true }
  );

  if (!user) {
    const accountExists = await User.exists({ _id: req.userId });

    if (!accountExists) {
      return res.status(404).json({ message: "Account not found." });
    }

    return res.status(400).json({ message: "Not enough demo balance." });
  }

  const bill = await BillPayment.create({
    userId: user._id,
    category,
    provider: provider.trim(),
    customerReference: customerReference.trim(),
    amountCents,
  });

  await Transaction.create({
    userId: user._id,
    senderName: user.name,
    type: "bill_payment",
    amountCents,
    balanceAfterCents: user.balanceCents,
    details: {
      billPaymentId: String(bill._id),
      category,
      provider: provider.trim(),
      customerReference: customerReference.trim(),
      status: "simulated",
    },
  });

  return res.json({
    message: "Demo bill payment recorded.",
    category,
    amount: (amountCents / 100).toFixed(2),
    balance: (user.balanceCents / 100).toFixed(2),
    note: "This does not contact a real bill provider.",
  });
}

async function getBillHistory(req, res) {
  const bills = await BillPayment.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return res.json(
    bills.map((bill) => ({
      id: String(bill._id),
      category: bill.category,
      provider: bill.provider,
      customerReference: bill.customerReference,
      amount: (bill.amountCents / 100).toFixed(2),
      status: bill.status,
      createdAt: bill.createdAt,
    }))
  );
}

module.exports = { payBill, getBillHistory };
