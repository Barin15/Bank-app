const mongoose = require("mongoose");
const LoanRequest = require("../models/loanRequest");
const User = require("../models/user");
const Transaction = require("../models/transaction");

async function getPendingLoans(req, res) {
  const loans = await LoanRequest.find({ status: "pending" })
    .populate("userId", "name email accountNumber")
    .sort({ createdAt: 1 })
    .lean();

  return res.json(
    loans.map((loan) => ({
      id: String(loan._id),
      amount: (loan.amountCents / 100).toFixed(2),
      purpose: loan.purpose,
      status: loan.status,
      createdAt: loan.createdAt,
      user: loan.userId
        ? {
            id: String(loan.userId._id),
            name: loan.userId.name,
            email: loan.userId.email,
            accountNumber: loan.userId.accountNumber,
          }
        : null,
    }))
  );
}

async function approveLoan(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid loan request ID." });
  }

  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const loan = await LoanRequest.findOne({
        _id: req.params.id,
        status: "pending",
      }).session(session);

      if (!loan) {
        const error = new Error("LOAN_NOT_PENDING");
        throw error;
      }

      const user = await User.findByIdAndUpdate(
        loan.userId,
        { $inc: { balanceCents: loan.amountCents } },
        { new: true, session }
      );

      if (!user) {
        throw new Error("USER_NOT_FOUND");
      }

      loan.status = "approved";
      loan.reviewedBy = req.userId;
      loan.reviewedAt = new Date();
      await loan.save({ session });

      await Transaction.create(
        [
          {
            userId: user._id,
            senderName: "Demo Bank",
            type: "loan_approved",
            amountCents: loan.amountCents,
            balanceAfterCents: user.balanceCents,
            details: {
              loanRequestId: String(loan._id),
              approvedBy: String(req.userId),
              source: "demo",
            },
          },
        ],
        { session }
      );

      result = {
        loanId: String(loan._id),
        amount: (loan.amountCents / 100).toFixed(2),
        balance: (user.balanceCents / 100).toFixed(2),
      };
    });

    return res.json({
      message: "Loan approved and demo funds added.",
      ...result,
    });
  } catch (error) {
    if (error.message === "LOAN_NOT_PENDING") {
      return res.status(404).json({
        message: "Pending loan request not found. It may already be reviewed.",
      });
    }

    if (error.message === "USER_NOT_FOUND") {
      return res.status(404).json({ message: "Loan applicant not found." });
    }

    console.error(error);
    return res.status(500).json({
      message: "Could not approve the loan. Check that MongoDB supports transactions.",
    });
  } finally {
    await session.endSession();
  }
}

async function declineLoan(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid loan request ID." });
  }

  const loan = await LoanRequest.findOneAndUpdate(
    { _id: req.params.id, status: "pending" },
    {
      $set: {
        status: "declined",
        reviewedBy: req.userId,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!loan) {
    return res.status(404).json({
      message: "Pending loan request not found. It may already be reviewed.",
    });
  }

  return res.json({
    message: "Loan request declined.",
    loanId: String(loan._id),
    status: loan.status,
  });
}

module.exports = { getPendingLoans, approveLoan, declineLoan };
