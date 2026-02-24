const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const User = require("../models/User");
const PasswordResetToken = require("../models/passwordResetToken");

const hashResetToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const sendResetEmail = async ({ to, resetLink }) => {
  if (!to) {
    return { skipped: true };
  }
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !port || !user || !pass) {
    return { skipped: true };
  }

  const transporter = nodemailer.createTransport({
    host,
    port: Number(port),
    secure: Number(port) === 465,
    auth: { user, pass },
    family: 4,
  });

  await transporter.sendMail({
    from,
    to,
    subject: "Password reset",
    text: `Reset your password using this link: ${resetLink}`,
  });

  return { skipped: false };
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.registerUser = async (req, res) => {
  try {
   const {
  email,
  password,
  role,
  firstName,
  lastName,
  participantType,
  collegeName,
  contactNumber,
} = req.body;


    // 1. Basic validation
    if (!email || !password || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // 2. Only participants can self-register
    if (role !== "participant") {
      return res.status(403).json({
        message: "Only participants can self-register",
      });
    }

    // 3. Enforce required participant fields
    if (!firstName || !lastName || !participantType || !collegeName || !contactNumber) {
      return res.status(400).json({
        message: "Participant details are required",
      });
    }

    const allowedParticipantTypes = ["IIIT", "NON-IIIT"];
    if (!allowedParticipantTypes.includes(participantType)) {
      return res.status(400).json({ message: "Invalid participant type" });
    }

    if (role === "participant" && participantType === "IIIT") {
      const allowedDomains = ["@iiit.ac.in", "@research.iiit.ac.in", "@students.iiit.ac.in"];
      const isAllowed = allowedDomains.some((domain) => email.endsWith(domain));
      if (!isAllowed) {
        return res.status(400).json({
          message: "IIIT participants must use institute email",
        });
      }
    }

    // 4. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    // 5. Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 6. Create user
    const user = await User.create({
      role,
      email,
      password: hashedPassword,

      // participant fields
      firstName,
      lastName,
      participantType,
      collegeName,
      contactNumber,
});


    // 7. Respond (never send password back)
    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        participantType: user.participantType,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};


// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Basic validation
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    // 2. Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 3. Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: "Account disabled" });
    }

    // 4. Generate JWT
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 5. Respond
    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
      },
    });
    console.log("JWT_SECRET at sign:", process.env.JWT_SECRET);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Change password for logged-in user
// @route   POST /api/auth/change-password
// @access  Protected
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password required" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    const saltRounds = 10;
    user.password = await bcrypt.hash(newPassword, saltRounds);
    await user.save();

    res.json({ message: "Password updated" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Request password reset link (participant only)
// @route   POST /api/auth/forgot-password
// @access  Public
exports.requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email });
    if (!user || user.role !== "participant") {
      return res.json({ message: "If the account exists, a reset link was sent" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(token);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await PasswordResetToken.create({
      user: user._id,
      tokenHash,
      expiresAt,
    });

    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;
    let requestOrigin = "";
    if (originHeader) {
      requestOrigin = originHeader;
    } else if (refererHeader) {
      try {
        requestOrigin = new URL(refererHeader).origin;
      } catch (error) {
        requestOrigin = "";
      }
    }
    const appUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || requestOrigin || "";
    const resetLink = appUrl
      ? `${String(appUrl).replace(/\/$/, "")}/?resetToken=${token}`
      : token;

    try {
      await sendResetEmail({ to: user.email, resetLink });
    } catch (mailError) {
      console.error("Reset email failed", mailError);
    }

    return res.json({ message: "If the account exists, a reset link was sent" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Reset password with token (participant only)
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;
    if (!token || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "Token and passwords are required" });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const tokenHash = hashResetToken(token);
    const resetRecord = await PasswordResetToken.findOne({ tokenHash, usedAt: null });
    if (!resetRecord || resetRecord.expiresAt < new Date()) {
      return res.status(400).json({ message: "Reset link is invalid or expired" });
    }

    const user = await User.findById(resetRecord.user);
    if (!user || user.role !== "participant") {
      return res.status(400).json({ message: "Reset link is invalid or expired" });
    }

    const saltRounds = 10;
    user.password = await bcrypt.hash(newPassword, saltRounds);
    await user.save();

    resetRecord.usedAt = new Date();
    await resetRecord.save();

    res.json({ message: "Password updated" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
