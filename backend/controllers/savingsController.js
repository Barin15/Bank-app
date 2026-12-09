const mongoose = require("mongoose");
const User = require("../models/user");
const Transaction = require("../models/transaction");
const FixedDeposit = require("../models/fixedDeposit");

const SAVINGS_RATE = Number(process.env.SAVINGS_RATE_PERCENT || 4);
const FIXED_RATE = Number(process.env.FIXED_DEPOSIT_RATE_PERCENT || 6);

function amountToCents(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;

  const text = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;

  const [whole, fraction = ""] = text.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));

  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

async function runTransaction(work) {
  const session = await mongoose.startSession();

  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

async function getRates(req, res) {
  return res.json({
    savingsRatePercent: SAVINGS_RATE,
    fixedDepositRatePercent: FIXED_RATE,
    note: "These are demo rates, not real financial product rates.",
  });
}

async function getSavings(req, res) {
  const user = await User.findById(req.userId).select(
    "savingsBalanceCents"
  );

  if (!user) {
    return res.status(404).json({ message: "Account not found." });
  }

  const balanceCents = user.savingsBalanceCents || 0;
  const estimatedInterestCents = Math.round(
    balanceCents * SAVINGS_RATE / 100
  );

  return res.json({
    balance: (balanceCents / 100).toFixed(2),
    ratePercent: SAVINGS_RATE,
    estimatedAnnualInterest: (estimatedInterestCents / 100).toFixed(2),
    note: "Demo estimate only; savings interest is not automatically added.",
  });
}

async function moveSavings(req, res, direction) {
  const amountCents = amountToCents(req.body.amount);

  if (amountCents === null) {
    return res.status(400).json({
      message: "Enter a positive amount with no more than 2 decimal places.",
    });
  }

  try {
    const updatedUser = await runTransaction(async (session) => {
      await User.updateOne(
        {
          _id: req.userId,
          savingsBalanceCents: { $exists: false },
        },
        { $set: { savingsBalanceCents: 0 } },
        { session }
      );

      const filter = { _id: req.userId };
      const update = {};

      if (direction === "into_savings") {
        filter.balanceCents = { $gte: amountCents };
        update.$inc = {
          balanceCents: -amountCents,
          savingsBalanceCents: amountCents,
        };
      } else {
        filter.savingsBalanceCents = { $gte: amountCents };
        update.$inc = {
          balanceCents: amountCents,
          savingsBalanceCents: -amountCents,
        };
      }

      const user = await User.findOneAndUpdate(filter, update, {
        new: true,
        session,
      });

      if (!user) {
        const exists = await User.exists({ _id: req.userId }).session(session);
        throw new Error(exists ? "INSUFFICIENT_BALANCE" : "ACCOUNT_NOT_FOUND");
      }

      await Transaction.create(
        [
          {
            userId: user._id,
            senderName: user.name,
            type: direction === "into_savings"
              ? "savings_deposit"
              : "savings_withdrawal",
            amountCents,
            balanceAfterCents: user.balanceCents,
            details: {
              savingsBalance: (user.savingsBalanceCents / 100).toFixed(2),
            },
          },
        ],
        { session }
      );

      return user;
    });

    return res.json({
      message: direction === "into_savings"
        ? "Money moved into demo savings."
        : "Money moved out of demo savings.",
      savingsBalance: (updatedUser.savingsBalanceCents / 100).toFixed(2),
      mainBalance: (updatedUser.balanceCents / 100).toFixed(2),
    });
  } catch (error) {
    if (error.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({ message: "Account not found." });
    }

    if (error.message === "INSUFFICIENT_BALANCE") {
      return res.status(400).json({ message: "Not enough balance." });
    }

    console.error(error);
    return res.status(500).json({ message: "Could not move the demo funds." });
  }
}

function depositToSavings(req, res) {
  return moveSavings(req, res, "into_savings");
}

function withdrawFromSavings(req, res) {
  return moveSavings(req, res, "out_of_savings");
}

async function createFixedDeposit(req, res) {
  const amountCents = amountToCents(req.body.amount);
  const termMonths = Number(req.body.termMonths);

  if (amountCents === null || ![3, 6, 12].includes(termMonths)) {
    return res.status(400).json({
      message: "Enter a positive amount and a term of 3, 6, or 12 months.",
    });
  }

  try {
    const result = await runTransaction(async (session) => {
      const user = await User.findOneAndUpdate(
        {
          _id: req.userId,
          balanceCents: { $gte: amountCents },
        },
        { $inc: { balanceCents: -amountCents } },
        { new: true, session }
      );

      if (!user) {
        const exists = await User.exists({ _id: req.userId }).session(session);
        throw new Error(exists ? "INSUFFICIENT_BALANCE" : "ACCOUNT_NOT_FOUND");
      }

      const maturityAt = new Date();
      maturityAt.setMonth(maturityAt.getMonth() + termMonths);

      const [deposit] = await FixedDeposit.create(
        [
          {
            userId: user._id,
            principalCents: amountCents,
            ratePercent: FIXED_RATE,
            termMonths,
            maturityAt,
          },
        ],
        { session }
      );

      await Transaction.create(
        [
          {
            userId: user._id,
            senderName: user.name,
            type: "fixed_deposit_opened",
            amountCents,
            balanceAfterCents: user.balanceCents,
            details: {
              fixedDepositId: String(deposit._id),
              termMonths,
            },
          },
        ],
        { session }
      );

      return { deposit, user };
    });

    return res.status(201).json({
      message: "Demo fixed deposit created.",
      id: String(result.deposit._id),
      principal: (amountCents / 100).toFixed(2),
      ratePercent: FIXED_RATE,
      termMonths,
      maturityAt: result.deposit.maturityAt,
      mainBalance: (result.user.balanceCents / 100).toFixed(2),
    });
  } catch (error) {
    if (error.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({ message: "Account not found." });
    }

    if (error.message === "INSUFFICIENT_BALANCE") {
      return res.status(400).json({ message: "Not enough demo balance." });
    }

    console.error(error);
    return res.status(500).json({ message: "Could not create the fixed deposit." });
  }
}

async function getFixedDeposits(req, res) {
  const deposits = await FixedDeposit.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .lean();

  return res.json(
    deposits.map((deposit) => ({
      id: String(deposit._id),
      principal: (deposit.principalCents / 100).toFixed(2),
      ratePercent: deposit.ratePercent,
      termMonths: deposit.termMonths,
      maturityAt: deposit.maturityAt,
      status: deposit.status,
    }))
  );
}

async function claimFixedDeposit(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid fixed deposit ID." });
  }

  try {
    const result = await runTransaction(async (session) => {
      const deposit = await FixedDeposit.findOne({
        _id: req.params.id,
        userId: req.userId,
        status: "locked",
      }).session(session);

      if (!deposit) throw new Error("DEPOSIT_NOT_FOUND");

      if (deposit.maturityAt.getTime() > Date.now()) {
        throw new Error("NOT_MATURE");
      }

      const interestCents = Math.round(
        deposit.principalCents *
          (deposit.ratePercent / 100) *
          (deposit.termMonths / 12)
      );
      const payoutCents = deposit.principalCents + interestCents;

      const user = await User.findByIdAndUpdate(
        req.userId,
        { $inc: { balanceCents: payoutCents } },
        { new: true, session }
      );

      if (!user) throw new Error("ACCOUNT_NOT_FOUND");

      deposit.status = "claimed";
      await deposit.save({ session });

      await Transaction.create(
        [
          {
            userId: user._id,
            senderName: user.name,
            type: "fixed_deposit_claimed",
            amountCents: payoutCents,
            balanceAfterCents: user.balanceCents,
            details: {
              fixedDepositId: String(deposit._id),
              interestCents,
            },
          },
        ],
        { session }
      );

      return { user, interestCents, payoutCents };
    });

    return res.json({
      message: "Demo fixed deposit claimed.",
      interest: (result.interestCents / 100).toFixed(2),
      payout: (result.payoutCents / 100).toFixed(2),
      balance: (result.user.balanceCents / 100).toFixed(2),
    });
  } catch (error) {
    if (error.message === "DEPOSIT_NOT_FOUND") {
      return res.status(404).json({
        message: "Locked fixed deposit not found.",
      });
    }

    if (error.message === "NOT_MATURE") {
      return res.status(400).json({
        message: "This fixed deposit has not matured yet.",
      });
    }

    if (error.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({ message: "Account not found." });
    }

    console.error(error);
    return res.status(500).json({ message: "Could not claim the fixed deposit." });
  }
}

module.exports = {
  getRates,
  getSavings,
  depositToSavings,
  withdrawFromSavings,
  createFixedDeposit,
  getFixedDeposits,
  claimFixedDeposit,
};
