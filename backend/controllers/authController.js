const { randomInt } = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");

async function generateAccountNumber() {
  let accountNumber;
  do {
    accountNumber = String(randomInt(1_000_000_000, 10_000_000_000));
  } while (await User.exists({ accountNumber }));
  return accountNumber;
}

function createToken(userId) {
  return jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, { expiresIn: "2h" });
}

async function register(req, res) {
  const { name, email, password } = req.body;
  if (
    typeof name !== "string" || typeof email !== "string" ||
    typeof password !== "string" || !name.trim() ||
    !email.trim().includes("@") || password.length < 8
  ) {
    return res.status(400).json({
      message: "Enter your name, a valid email, and a password of at least 8 characters.",
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  if (await User.exists({ email: cleanEmail })) {
    return res.status(409).json({ message: "That email is already registered." });
  }

  const user = await User.create({
    name: name.trim(),
    email: cleanEmail,
    passwordHash: await bcrypt.hash(password, 10),
    accountNumber: await generateAccountNumber(),
    balanceCents: 0,
  });

  return res.status(201).json({
    message: "Demo account created.",
    token: createToken(user._id),
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      accountNumber: user.accountNumber,
      balance: "0.00",
      role: user.role || "user",
    },
  });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Enter your email and password." });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }

  if (user.suspended) {
    return res.status(403).json({ message: "This account is suspended. Contact the demo administrator." });
  }

  return res.json({
    message: "Login successful.",
    token: createToken(user._id),
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      accountNumber: user.accountNumber,
      balance: (user.balanceCents / 100).toFixed(2),
      role: user.role || "user",
    },
  });
}

module.exports = { register, login };
