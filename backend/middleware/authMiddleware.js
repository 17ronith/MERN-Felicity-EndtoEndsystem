const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.protect = async (req, res, next) => {
  try {
    let token;

        console.log("JWT_SECRET at verify:", process.env.JWT_SECRET);

    // 1️⃣ Check if Authorization header exists
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      // Extract token after "Bearer "
      token = req.headers.authorization.split(" ")[1];
    }

    // 2️⃣ If no token provided
    if (!token) {
      return res.status(401).json({
        message: "Not authorized, no token provided",
      });
    }

    // 3️⃣ Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select(
      "role participantType email isActive"
    );

    if (!user) {
      return res.status(401).json({ message: "Not authorized" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Account disabled" });
    }

    // 4️⃣ Attach decoded data to request
    req.user = {
      id: user._id.toString(),
      role: user.role,
      participantType: user.participantType,
      email: user.email,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Not authorized, token invalid or expired",
    });
  }
};

/**
 * Role-based authorization middleware
 * Usage: authorize("admin") or authorize("admin", "organizer")
 */
exports.authorize = (...allowedRoles) => {
  return (req, res, next) => {
    // Ensure protect middleware ran first
    if (!req.user) {
      return res.status(401).json({
        message: "Not authorized",
      });
    }

    // Check if user's role is allowed
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden: You do not have permission",
      });
    }

    next();
  };
};