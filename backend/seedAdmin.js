require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { randomInt } = require("crypto");
const User = require("./models/user");

async function generateAccountNumber() {
  let accountNumber;

  do {
    accountNumber = String(randomInt(1_000_000_000, 10_000_000_000));
  } while (await User.exists({ accountNumber }));

  return accountNumber;
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!process.env.MONGO_URI || !email || !password) {
    throw new Error("Set MONGO_URI, ADMIN_EMAIL, and ADMIN_PASSWORD in .env.");
  }

  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  let admin = await User.findOne({ email });

  if (admin) {
    admin.role = "admin";
    await admin.save();
    console.log("Existing account is now an admin:", email);
  } else {
    admin = await User.create({
      name: "Demo Admin",
      email,
      passwordHash: await bcrypt.hash(password, 10),
      accountNumber: await generateAccountNumber(),
      role: "admin",
      balanceCents: 0,
    });
    console.log("Demo admin account created:", admin.email);
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error("Could not create demo admin:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});