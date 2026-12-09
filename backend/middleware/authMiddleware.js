const jwt = require("jsonwebtoken");
const User = require("../models/user");

async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || "";

  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Please log in first.",
    });
  }

  const token = authorization.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
  } catch {
    return res.status(401).json({
      message: "Your login token is invalid or expired.",
    });
  }

  try {
    const user = await User.findById(req.userId).select("suspended");
    if (!user) return res.status(401).json({ message: "Account not found. Please log in again." });
    if (user.suspended) return res.status(403).json({ message: "This account is suspended." });
    return next();
  } catch (error) {
    console.error("Authentication check failed:", error.message);
    return res.status(500).json({ message: "Could not verify your account." });
  }
}

module.exports = requireAuth;
