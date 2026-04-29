const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { validationResult } = require('express-validator');
const User = require('../models/User');

// ─────────────────────────────────────────────
// REGISTER
// ─────────────────────────────────────────────
async function register(req, res) {
  // Validate incoming fields
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, email, username, password, role } = req.body;

  // Check allowed roles
  const allowedRoles = ['admin', 'manager', 'user'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ success: false, message: 'Role must be admin, manager, or user.' });
  }

  // Check duplicates
  if (User.findByEmail(email)) {
    return res.status(409).json({ success: false, message: 'Email already registered.' });
  }
  if (User.findByUsername(username)) {
    return res.status(409).json({ success: false, message: 'Username already taken.' });
  }

  // ── STEP 1: Hash the password (bcrypt, 12 salt rounds) ──
  const hashedPassword = await bcrypt.hash(password, 12);

  // ── STEP 2: Generate a TOTP secret for 2FA ──
  const twoFactorSecret = speakeasy.generateSecret({
    name: `${process.env.APP_NAME} (${email})`,
    length: 20,
  });

  // ── STEP 3: Persist user (hashed password + 2FA secret) ──
  const user = User.create({
    name,
    email,
    username,
    hashedPassword,          // bcrypt hash stored, never plain text
    role,
    twoFactorSecret: twoFactorSecret.base32,
  });

  // ── STEP 4: Generate QR code for authenticator app ──
  const qrCodeDataUrl = await QRCode.toDataURL(twoFactorSecret.otpauth_url);

  return res.status(201).json({
    success: true,
    message: 'Registration successful. Scan the QR code with your authenticator app.',
    userId: user.id,
    qrCode: qrCodeDataUrl,                    // base64 PNG — display in frontend
    manualEntryKey: twoFactorSecret.base32,   // fallback for manual entry
  });
}

// ─────────────────────────────────────────────
// LOGIN (Step 1 of 2 — password check only)
// ─────────────────────────────────────────────
async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { emailOrUsername, password } = req.body;

  // Find user by email or username
  const user =
    User.findByEmail(emailOrUsername) || User.findByUsername(emailOrUsername);

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });
  }

  // ── Compare submitted password with stored bcrypt hash ──
  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });
  }

  // Password correct → prompt for 2FA (do NOT issue JWT yet)
  return res.status(200).json({
    success: true,
    message: 'Password verified. Please enter your 2FA code.',
    userId: user.id,   // frontend uses this to call /verify-2fa
    requires2FA: true,
  });
}

// ─────────────────────────────────────────────
// VERIFY 2FA (Step 2 of 2 — issues JWT on success)
// ─────────────────────────────────────────────
function verify2FA(req, res) {
  const { userId, token: totpCode } = req.body;

  if (!userId || !totpCode) {
    return res.status(400).json({ success: false, message: 'userId and token are required.' });
  }

  const user = User.findById(userId);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  // ── Verify the 6-digit TOTP code against the stored secret ──
  const isValid = speakeasy.totp.verify({
    secret: user.twoFactorSecret,
    encoding: 'base32',
    token: totpCode,
    window: 1, // allow 30s clock drift
  });

  if (!isValid) {
    return res.status(401).json({ success: false, message: 'Invalid 2FA code. Try again.' });
  }

  // Mark 2FA as enabled (first successful verification)
  User.enableTwoFactor(user.id);

  // ── Both factors verified → generate JWT ──
  const jwtPayload = {
    id: user.id,
    role: user.role,
    name: user.name,
  };

  const jwtToken = jwt.sign(jwtPayload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });

  return res.status(200).json({
    success: true,
    message: 'Authentication successful.',
    token: jwtToken,          // client stores this and sends in Authorization header
    user: User.sanitize(user),
  });
}

// ─────────────────────────────────────────────
// GET CURRENT USER (from token)
// ─────────────────────────────────────────────
function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: User.sanitize(req.user),
  });
}

module.exports = { register, login, verify2FA, getMe };
