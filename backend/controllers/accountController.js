const User = require("../models/user");
const Transaction = require("../models/transaction");

function amountToCents(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const text = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

async function getMyAccount(req, res) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: "Account not found." });
  return res.json({
    id: String(user._id),
    name: user.name,
    email: user.email,
    accountNumber: user.accountNumber,
    balance: (user.balanceCents / 100).toFixed(2),
    role: user.role || "user",
  });
}

async function changeBalance(req, res, direction, type) {
  const amountCents = amountToCents(req.body.amount);
  if (amountCents === null) {
    return res.status(400).json({ message: "Enter a positive amount with no more than 2 decimal places." });
  }

  let user;
  if (direction === "credit") {
    user = await User.findByIdAndUpdate(req.userId, { $inc: { balanceCents: amountCents } }, { new: true });
  } else {
    user = await User.findOneAndUpdate(
      { _id: req.userId, balanceCents: { $gte: amountCents } },
      { $inc: { balanceCents: -amountCents } },
      { new: true }
    );
  }

  if (!user) {
    const exists = await User.exists({ _id: req.userId });
    if (!exists) return res.status(404).json({ message: "Account not found." });
    return res.status(400).json({ message: "Not enough demo balance." });
  }

  await Transaction.create({
    userId: user._id,
    senderName: user.name,
    type,
    amountCents,
    balanceAfterCents: user.balanceCents,
    details: { source: "demo" },
  });

  return res.json({
    message: "Demo " + type + " successful.",
    amount: (amountCents / 100).toFixed(2),
    balance: (user.balanceCents / 100).toFixed(2),
  });
}

function deposit(req, res) { return changeBalance(req, res, "credit", "deposit"); }
function withdraw(req, res) { return changeBalance(req, res, "debit", "withdrawal"); }
module.exports = { getMyAccount, deposit, withdraw };
