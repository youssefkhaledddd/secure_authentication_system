const User = require('../models/User');

// ── ADMIN CONTROLLER ──────────────────────────────────────────
// Only accessible by role: admin

function adminDashboard(req, res) {
  const allUsers = User.findAll(); // sanitized (no passwords/secrets)
  return res.status(200).json({
    success: true,
    page: 'Admin Dashboard',
    message: `Welcome, Admin ${req.user.name}. You have full system access.`,
    stats: {
      totalUsers: allUsers.length,
      admins: allUsers.filter(u => u.role === 'admin').length,
      managers: allUsers.filter(u => u.role === 'manager').length,
      users: allUsers.filter(u => u.role === 'user').length,
    },
    allUsers, // admin can see all registered users
  });
}

// ── MANAGER CONTROLLER ───────────────────────────────────────
// Only accessible by role: manager (and admin if desired)

function managerDashboard(req, res) {
  const regularUsers = User.findAll().filter(u => u.role === 'user');
  return res.status(200).json({
    success: true,
    page: 'Manager Dashboard',
    message: `Welcome, Manager ${req.user.name}. You can manage regular users.`,
    managedUsers: regularUsers,
  });
}

// ── USER CONTROLLER ───────────────────────────────────────────
// Only accessible by role: user

function userProfile(req, res) {
  return res.status(200).json({
    success: true,
    page: 'User Profile',
    message: `Welcome, ${req.user.name}. This is your personal profile.`,
    profile: User.sanitize(req.user),
  });
}

// ── SHARED DASHBOARD ─────────────────────────────────────────
// Any authenticated user can access this

function dashboard(req, res) {
  return res.status(200).json({
    success: true,
    page: 'Dashboard',
    message: `Hello ${req.user.name}! You are logged in as ${req.user.role}.`,
    user: User.sanitize(req.user),
  });
}

module.exports = { adminDashboard, managerDashboard, userProfile, dashboard };
