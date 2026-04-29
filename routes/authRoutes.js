const express = require('express');
const { body } = require('express-validator');
const { register, login, verify2FA, getMe } = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// ── POST /api/auth/register ──────────────────────────────────
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('Valid email is required.').normalizeEmail(),
    body('username')
      .trim()
      .isLength({ min: 3 })
      .withMessage('Username must be at least 3 characters.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters.'),
    body('role')
      .isIn(['admin', 'manager', 'user'])
      .withMessage('Role must be admin, manager, or user.'),
  ],
  register
);

// ── POST /api/auth/login ─────────────────────────────────────
router.post(
  '/login',
  [
    body('emailOrUsername').trim().notEmpty().withMessage('Email or username is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  login
);

// ── POST /api/auth/verify-2fa ────────────────────────────────
// Completes login: verifies TOTP code and issues JWT
router.post('/verify-2fa', verify2FA);

// ── GET /api/auth/me ─────────────────────────────────────────
// Returns current user info from token (token required)
router.get('/me', verifyToken, getMe);

module.exports = router;
