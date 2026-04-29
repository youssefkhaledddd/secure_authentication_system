const { readDB, writeDB } = require('../config/database');
const { v4: uuidv4 } = require('crypto');

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

const User = {
  /**
   * Find a user by email
   */
  findByEmail(email) {
    const users = readDB();
    return users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  /**
   * Find a user by id
   */
  findById(id) {
    const users = readDB();
    return users.find(u => u.id === id) || null;
  },

  /**
   * Find a user by username
   */
  findByUsername(username) {
    const users = readDB();
    return users.find(u => u.username.toLowerCase() === username.toLowerCase()) || null;
  },

  /**
   * Create a new user and persist to DB
   */
  create({ name, email, username, hashedPassword, role, twoFactorSecret }) {
    const users = readDB();
    const newUser = {
      id: generateId(),
      name,
      email,
      username,
      password: hashedPassword,    // stored as bcrypt hash, NEVER plain text
      role,                        // admin | manager | user
      twoFactorSecret,             // TOTP secret for authenticator app
      twoFactorEnabled: false,     // becomes true after first successful 2FA scan
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    writeDB(users);
    return newUser;
  },

  /**
   * Enable 2FA for a user after they scan the QR code
   */
  enableTwoFactor(id) {
    const users = readDB();
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    users[idx].twoFactorEnabled = true;
    writeDB(users);
    return users[idx];
  },

  /**
   * Return safe user object (no password, no 2FA secret)
   */
  sanitize(user) {
    const { password, twoFactorSecret, ...safe } = user;
    return safe;
  },

  /**
   * Get all users (admin only) - sanitized
   */
  findAll() {
    return readDB().map(u => User.sanitize(u));
  },
};

module.exports = User;
