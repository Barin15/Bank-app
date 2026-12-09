const User = require("../models/user");

async function requireAdmin(req, res, next) {
  const user = await User.findById(req.userId).select("role");

  if (!user) {
    return res.status(401).json({ message: "User account not found." });
  }

  if (user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required." });
  }

  next();
}

module.exports = requireAdmin;