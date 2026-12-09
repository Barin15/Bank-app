const LoanRequest = require("../models/loanRequest");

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

async function createLoanRequest(req, res) {
  const amountCents = amountToCents(req.body.amount);
  const { purpose } = req.body;

  if (
    amountCents === null ||
    typeof purpose !== "string" ||
    !purpose.trim()
  ) {
    return res.status(400).json({
      message: "Enter a positive amount and a reason for the demo request.",
    });
  }

  const request = await LoanRequest.create({
    userId: req.userId,
    amountCents,
    purpose: purpose.trim(),
  });

  return res.status(201).json({
    message: "Demo loan request saved as pending.",
    requestId: String(request._id),
    amount: (request.amountCents / 100).toFixed(2),
    purpose: request.purpose,
    status: request.status,
  });
}

async function getLoanRequests(req, res) {
  const requests = await LoanRequest.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .lean();

  return res.json(
    requests.map((request) => ({
      id: String(request._id),
      amount: (request.amountCents / 100).toFixed(2),
      purpose: request.purpose,
      status: request.status,
      createdAt: request.createdAt,
    }))
  );
}

module.exports = { createLoanRequest, getLoanRequests };