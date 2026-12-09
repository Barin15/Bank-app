require("dotenv").config();

const express = require("express");
const path = require("path");
const connectMongo = require("./config/mongo");

const authRoutes = require("./routes/authRoutes");
const accountRoutes = require("./routes/accountRoutes");
const transferRoutes = require("./routes/transferRoutes");
const billRoutes = require("./routes/billRoutes");
const loanRoutes = require("./routes/loanRoutes");
const savingsRoutes = require("./routes/savingsRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const adminRoutes = require("./routes/adminRoutes");

if (!process.env.JWT_SECRET) {
  throw new Error("Add JWT_SECRET to your backend .env file.");
}

const app = express();
const PORT = process.env.PORT || 3000;
const frontendDist = path.join(__dirname, "..", "frontend", "dist");

app.use(express.json());
app.use(express.static(frontendDist));

app.get("/", (req, res) => {
  res.json({ message: "Bank app demo backend is running." });
});

app.get("/api/health", (req, res) => {
  res.json({ server: "ok", database: "connected" });
});

app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/loans", loanRoutes);
app.use("/api/savings", savingsRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/admin", adminRoutes);

app.get("/{*path}", (req, res, next) => {
  if (req.path === "/api" || req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(frontendDist, "index.html"));
});

async function startServer() {
  try {
    await connectMongo();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Could not connect to MongoDB:", error.message);
    process.exit(1);
  }
}

startServer();