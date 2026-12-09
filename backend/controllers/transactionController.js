const Transaction = require("../models/transaction");
const User = require("../models/user");

async function getTransactions(req, res) {
  const transactions = await Transaction.find({ userId: req.userId })
    .populate("userId", "name")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const account = await User.findById(req.userId).select("accountNumber").lean();
  const senderNames = new Map();

  // Older received-transfer records did not save the sender. Find their
  // matching sent record so the recipient's own name is never shown as sender.
  for (const transaction of transactions) {
    if (
      transaction.type !== "transfer_received" ||
      (transaction.senderName && transaction.senderName !== "Unknown")
    ) continue;

    const createdAt = new Date(transaction.createdAt);
    const matchingSent = await Transaction.findOne({
      type: "transfer_sent",
      amountCents: transaction.amountCents,
      "details.destinationAccountNumber": account?.accountNumber,
      createdAt: {
        $gte: new Date(createdAt.getTime() - 5000),
        $lte: new Date(createdAt.getTime() + 5000),
      },
    }).populate("userId", "name").lean();

    if (matchingSent?.userId?.name) {
      senderNames.set(String(transaction._id), matchingSent.userId.name);
    }
  }

  return res.json(
    transactions.map((transaction) => ({
      id: String(transaction._id),
      type: transaction.type,
      senderName:
        transaction.senderName && transaction.senderName !== "Unknown"
          ? transaction.senderName
          : senderNames.get(String(transaction._id)) ||
            (transaction.type === "transfer_received"
              ? "Sender unavailable for older transfer"
              : transaction.userId?.name || "Unknown sender"),
      amount: (transaction.amountCents / 100).toFixed(2),
      balanceAfter: (transaction.balanceAfterCents / 100).toFixed(2),
      details: transaction.details || {},
      createdAt: transaction.createdAt,
    }))
  );
}

module.exports = { getTransactions };
