# 🔐 Secure Authentication System

**Course:** Data Integrity and Authentication  
**Assignment:** #2 — Secure Authentication System

---

## 📁 Project Structure

```
auth-system/
├── server.js                  # Express entry point
├── .env                       # Environment variables (JWT secret, port)
├── package.json
├── data/
│   └── users.json             # Database (auto-created at runtime)
├── config/
│   └── database.js            # JSON file DB read/write helpers
├── models/
│   └── User.js                # User CRUD, sanitize, findBy*
├── middleware/
│   └── auth.js                # verifyToken + requireRole (RBAC)
├── controllers/
│   ├── authController.js      # register, login, verify2FA, getMe
│   └── roleController.js      # dashboard, adminDashboard, managerDashboard, userProfile
├── routes/
│   ├── authRoutes.js          # /api/auth/* (public)
│   └── protectedRoutes.js     # /api/* (token-protected)
└── frontend/
    └── index.html             # Complete SPA frontend
```

---

## 🚀 How to Run

```bash
npm install
npm start
# Open http://localhost:3000
```

---

## 🔄 System Flow

1. **Register** → POST `/api/auth/register`
   - Name, email, username, password, role submitted
   - Password hashed with **bcrypt (12 rounds)** — plain text never stored
   - **TOTP 2FA secret** generated with `speakeasy`
   - QR code generated with `qrcode` → displayed to user
   - User saved to DB with hashed password + 2FA secret

2. **Scan QR Code** → User opens authenticator app and scans

3. **Login Step 1** → POST `/api/auth/login`
   - Email/username + password submitted
   - bcrypt compares submitted password with stored hash
   - If correct → returns `userId`, prompts for 2FA

4. **Login Step 2 (2FA)** → POST `/api/auth/verify-2fa`
   - 6-digit TOTP code verified via `speakeasy.totp.verify`
   - Both factors correct → **JWT issued** and returned to client

5. **Access Protected Routes** → client sends `Authorization: Bearer <token>`
   - `verifyToken` middleware decodes and validates JWT
   - `requireRole` middleware checks user's role

---

## 🔑 API Endpoints

### Public
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register new user, get QR code |
| POST | `/api/auth/login` | Step 1: verify password |
| POST | `/api/auth/verify-2fa` | Step 2: verify TOTP, get JWT |
| GET  | `/api/health` | Health check |

### Protected (require JWT token)
| Method | Route | Roles | Description |
|--------|-------|-------|-------------|
| GET | `/api/auth/me` | Any | Get current user from token |
| GET | `/api/dashboard` | Any | Shared dashboard |
| GET | `/api/admin` | Admin only | User stats + all users |
| GET | `/api/manager` | Manager only | View regular users |
| GET | `/api/profile` | User only | Own profile |

---

## 👥 Roles

| Role | Access |
|------|--------|
| `admin` | `/api/admin` — full user list + stats |
| `manager` | `/api/manager` — manage regular users |
| `user` | `/api/profile` — own profile only |

Unauthorized access returns **403 Forbidden**.

---

## 🛡️ Security Features

- ✅ Passwords hashed with **bcrypt** (12 salt rounds)
- ✅ **TOTP 2FA** via Google/Microsoft Authenticator or Authy
- ✅ **JWT** signed with secret, expires in 1 hour
- ✅ **Role-Based Access Control** (admin / manager / user)
- ✅ Input validation via `express-validator`
- ✅ Passwords and 2FA secrets never returned in API responses
- ✅ Duplicate email/username detection

---

## 🗄️ Database Schema (users.json)

```json
{
  "id": "auto-generated",
  "name": "John Doe",
  "email": "john@example.com",
  "username": "johndoe",
  "password": "$2a$12$...",        ← bcrypt hash (NEVER plain text)
  "role": "admin | manager | user",
  "twoFactorSecret": "BASE32...",  ← TOTP secret
  "twoFactorEnabled": true,
  "createdAt": "2026-04-23T..."
}
```

---

## 📱 2FA Setup (Demo Steps)

1. Install **Google Authenticator** on your phone
2. Register a new user on the app
3. Scan the QR code shown after registration
4. On login, enter the 6-digit code from the app

---

## 🌿 Git Workflow

```bash
git init
git add .
git commit -m "Initial project structure"
# ... develop features ...
git commit -m "Add bcrypt password hashing"
git commit -m "Add TOTP 2FA with speakeasy"
git commit -m "Add JWT token generation"
git commit -m "Add RBAC middleware"
git commit -m "Add protected routes"
git commit -m "Complete frontend SPA"
git remote add origin https://github.com/YOUR_USERNAME/secure-auth-system.git
git push -u origin main
```
