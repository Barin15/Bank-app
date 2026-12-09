const User = require("../models/user");
const Transaction = require("../models/transaction");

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

async function transfer(req, res) {
  const {
    destinationBank,
    destinationAccountNumber,
    recipientName = "",
  } = req.body;

  const amountCents = amountToCents(req.body.amount);

  if (
    typeof destinationBank !== "string" ||
    !destinationBank.trim() ||
    typeof destinationAccountNumber !== "string" ||
    !/^[A-Za-z0-9-]{6,34}$/.test(destinationAccountNumber.trim()) ||
    amountCents === null
  ) {
    return res.status(400).json({
      message: "Enter a bank, valid account number, and positive amount.",
    });
  }

  const sender = await User.findById(req.userId);

  if (!sender) {
    return res.status(404).json({ message: "Account not found." });
  }

  const recipient = await User.findOne({
    accountNumber: destinationAccountNumber.trim(),
  });

  if (recipient && String(recipient._id) === String(sender._id)) {
    return res.status(400).json({
      message: "You can’t transfer to your own account.",
    });
  }

  if (sender.balanceCents < amountCents) {
    return res.status(400).json({ message: "Not enough demo balance." });
  }

  sender.balanceCents -= amountCents;
  await sender.save();

  if (recipient) {
    recipient.balanceCents += amountCents;
    await recipient.save();
  }

  await Transaction.create([
    {
      userId: sender._id,
      senderName: sender.name,
      type: "transfer_sent",
      amountCents,
      balanceAfterCents: sender.balanceCents,
      details: {
        destinationBank: destinationBank.trim(),
        destinationAccountNumber: destinationAccountNumber.trim(),
        recipientName:
          typeof recipientName === "string" ? recipientName.trim() : "",
        status: "simulated",
      },
    },
    ...(recipient
      ? [{
          userId: recipient._id,
          senderName: sender.name,
          type: "transfer_received",
          amountCents,
          balanceAfterCents: recipient.balanceCents,
          details: { status: "simulated" },
        }]
      : []),
  ]);

  return res.json({
    message: "Demo transfer recorded.",
    amount: (amountCents / 100).toFixed(2),
    balance: (sender.balanceCents / 100).toFixed(2),
    recipientCreditedInDemo: Boolean(recipient),
    note: "This does not send money through a real bank.",
  });
}

module.exports = { transfer };
