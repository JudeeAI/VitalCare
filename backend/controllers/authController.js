const asyncHandler = require("express-async-handler");
const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const apiResponse = require("../utils/apiResponse");
const { sendPasswordResetEmail } = require("../services/emailService");

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  // Cross-origin deployments (e.g. Vercel frontend + Render API) require SameSite=None; Secure
  // when CLIENT_URL is on a different origin; default to "none" in production when HTTPS is used.
  const sameSite = process.env.COOKIE_SAMESITE || (isProd ? "none" : "lax");
  return {
    httpOnly: true,
    secure: isProd || sameSite === "none",
    sameSite,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public (in production, restrict creation of 'admin' role to existing admins)
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    res.status(400);
    throw new Error("A user with this email already exists");
  }

  // Only allow 'nurse' or 'student_nurse' on public self-registration.
  const safeRole = ["nurse", "student_nurse"].includes(role) ? role : "nurse";

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: safeRole,
  });

  const token = generateToken(user._id, user.role);
  res.cookie("token", token, getCookieOptions());

  apiResponse(res, 201, true, "User registered successfully", {
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error("This account has been deactivated. Contact an administrator.");
  }

  const token = generateToken(user._id, user.role);
  res.cookie("token", token, getCookieOptions());

  apiResponse(res, 200, true, "Login successful", {
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// @desc    Logout user (clears cookie with matching attributes)
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = asyncHandler(async (req, res) => {
  const { maxAge: _maxAge, ...clearOpts } = getCookieOptions();
  res.clearCookie("token", clearOpts);
  apiResponse(res, 200, true, "Logged out successfully");
});

// @desc    Request password reset (issues a reset token & emails link when SMTP configured)
// @route   POST /api/auth/reset-password
// @access  Public
const requestPasswordReset = asyncHandler(async (req, res) => {
  const normalizedEmail = String(req.body.email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  // Respond identically whether or not the user exists, to avoid leaking
  // which emails are registered.
  if (!user) {
    return apiResponse(res, 200, true, "If that account exists, a reset link has been sent");
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpires = Date.now() + 30 * 60 * 1000; // 30 minutes
  await user.save();

  const clientBase = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
  const resetUrl = `${clientBase}/reset-password/${resetToken}`;

  await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
  });

  apiResponse(res, 200, true, "If that account exists, a reset link has been sent", {
    devOnlyResetToken: process.env.NODE_ENV !== "production" ? resetToken : undefined,
    devOnlyResetUrl: process.env.NODE_ENV !== "production" ? resetUrl : undefined,
  });
});

// @desc    Reset password using a valid token
// @route   PUT /api/auth/reset-password/:token
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    res.status(400);
    throw new Error("Invalid or expired reset token");
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  apiResponse(res, 200, true, "Password reset successful");
});

// @desc    Get logged-in user's profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = asyncHandler(async (req, res) => {
  apiResponse(res, 200, true, "Profile fetched", {
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  requestPasswordReset,
  resetPassword,
  getProfile,
  getCookieOptions,
};
