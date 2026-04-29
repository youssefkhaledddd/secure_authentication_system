const express = require('express');
const { verifyToken, requireRole } = require('../middleware/auth');
const { adminDashboard, managerDashboard, userProfile, dashboard } = require('../controllers/roleController');

const router = express.Router();

// All routes below require a valid JWT token (verifyToken runs first)

// ── GET /api/dashboard ────────────────────────────────────────
// Any authenticated user (admin, manager, or user)
router.get('/dashboard', verifyToken, dashboard);

// ── GET /api/admin ────────────────────────────────────────────
// ONLY admin role
router.get('/admin', verifyToken, requireRole('admin'), adminDashboard);

// ── GET /api/manager ──────────────────────────────────────────
// ONLY manager role
router.get('/manager', verifyToken, requireRole('manager'), managerDashboard);

// ── GET /api/profile ──────────────────────────────────────────
// ONLY user role
router.get('/profile', verifyToken, requireRole('user'), userProfile);

module.exports = router;
