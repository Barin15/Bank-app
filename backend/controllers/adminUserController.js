const mongoose = require("mongoose");
const User = require("../models/user");

async function getUsers(req, res) {
  const users = await User.find({ role: "user" })
    .select("name email accountNumber suspended createdAt")
    .sort({ createdAt: -1 })
    .lean();

  return res.json(users.map((user) => ({
    id: String(user._id),
    name: user.name,
    email: user.email,
    accountNumber: user.accountNumber,
    suspended: Boolean(user.suspended),
    createdAt: user.createdAt,
  })));
}

async function setUserSuspension(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid user ID." });
  }
  if (typeof req.body.suspended !== "boolean") {
    return res.status(400).json({ message: "Choose whether to suspend or restore this account." });
  }

  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "user" },
    { $set: { suspended: req.body.suspended } },
    { new: true }
  ).select("name email accountNumber suspended createdAt").lean();

  if (!user) return res.status(404).json({ message: "User account not found." });

  return res.json({
    message: req.body.suspended ? "Account suspended." : "Account restored.",
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      accountNumber: user.accountNumber,
      suspended: Boolean(user.suspended),
      createdAt: user.createdAt,
    },
  });
}

module.exports = { getUsers, setUserSuspension };
