const mongoose = require("mongoose");

async function connectMongo() {
  if (!process.env.MONGO_URI) {
    throw new Error("Add MONGO_URI to your backend .env file.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected successfully.");
}

module.exports = connectMongo;