const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const googleClient = new OAuth2Client();

router.get("/google-config", (_req, res) => {
  res.json({ clientId: process.env.GOOGLE_CLIENT_ID || null });
});

function publicUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    username: user.username,
    email: user.email,
    role: user.role,
  };
}

function makeToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: "HS256",
    issuer: "boardbuddy-records-v2",
    subject: String(userId),
    expiresIn: "1d",
  });
}

router.post("/register", async (req, res) => {
  const { full_name, username, email, password, role } = req.body || {};
  const name = typeof full_name === "string" ? full_name.trim() : "";
  const normalizedUsername = typeof username === "string" && username.trim() ? username.trim().toLowerCase() : null;
  const normalizedEmail = typeof email === "string" && email.trim() ? email.trim().toLowerCase() : null;

  if (name.length < 2 || name.length > 150) {
    return res.status(400).json({ message: "Full name must be 2 to 150 characters." });
  }
  if (!normalizedUsername && !normalizedEmail) {
    return res.status(400).json({ message: "Enter a username or email address." });
  }
  if (username != null && typeof username !== "string") {
    return res.status(400).json({ message: "Enter a valid username." });
  }
  if (normalizedUsername && !/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
    return res.status(400).json({ message: "Username must be 3 to 30 letters, numbers, or underscores." });
  }
  if (email != null && typeof email !== "string") {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (normalizedEmail && (normalizedEmail.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail))) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Password must be at least 8 characters and at most 72 bytes." });
  }
  if (role !== "landlord" && role !== "tenant") {
    return res.status(400).json({ message: "Choose landlord or tenant." });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await pool.execute(
      "INSERT INTO users (full_name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [name, normalizedUsername, normalizedEmail, passwordHash, role]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Username or email is already registered." });
    }
    throw error;
  }

  res.status(201).json({ message: "Account created. Please log in with your username or email and password." });
});

router.post("/login", async (req, res) => {
  const { password } = req.body || {};
  const identifier = req.body?.identifier ?? req.body?.email;
  const typedIdentifier = typeof identifier === "string" ? identifier.trim().toLowerCase() : "";
  const normalizedIdentifier = typedIdentifier.startsWith("@") && !typedIdentifier.slice(1).includes("@") ? typedIdentifier.slice(1) : typedIdentifier;
  if (!normalizedIdentifier || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Enter your username or email and password." });
  }

  const [rows] = await pool.execute(
    "SELECT id, full_name, username, email, password_hash, role FROM users WHERE email = ? OR username = ? LIMIT 1",
    [normalizedIdentifier, normalizedIdentifier]
  );
  const user = rows[0];
  if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Invalid username, email, or password." });
  }

  res.json({ token: makeToken(user.id), user: publicUser(user) });
});

router.post("/google", async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ message: "Google sign-in is not set up yet." });
  }

  const { credential, role } = req.body || {};
  if (typeof credential !== "string" || !credential || credential.length > 8192) {
    return res.status(400).json({ message: "Google sign-in did not return a valid token." });
  }

  let profile;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    profile = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: "Google sign-in failed. Please try again." });
  }

  if (!profile?.email_verified || !profile.sub || !profile.email) {
    return res.status(401).json({ message: "Google did not verify this email address." });
  }

  const email = profile.email.trim().toLowerCase();
  const name = (profile.name || email.split("@")[0]).trim().slice(0, 150);
  if (email.length > 255 || profile.sub.length > 255 || name.length < 2) {
    return res.status(400).json({ message: "Google account details are incomplete." });
  }

  const [googleUsers] = await pool.execute(
    "SELECT id, full_name, username, email, role FROM users WHERE google_id = ? LIMIT 1",
    [profile.sub]
  );
  if (googleUsers.length > 0) {
    const user = googleUsers[0];
    return res.json({ token: makeToken(user.id), user });
  }

  const [emailUsers] = await pool.execute(
    "SELECT id, full_name, username, email, google_id, role FROM users WHERE email = ? LIMIT 1",
    [email]
  );
  if (emailUsers.length > 0) {
    const user = emailUsers[0];
    if (user.google_id) {
      return res.status(409).json({ message: "This email is linked to another Google account." });
    }
    const googleOwnsEmail = email.endsWith("@gmail.com") ||
      (typeof profile.hd === "string" && email.endsWith(`@${profile.hd.toLowerCase()}`));
    if (!googleOwnsEmail) {
      return res.status(409).json({ message: "This email already has an account. Sign in with your password." });
    }
    try {
      const [linked] = await pool.execute(
        "UPDATE users SET google_id = ? WHERE id = ? AND google_id IS NULL",
        [profile.sub, user.id]
      );
      if (linked.affectedRows !== 1) {
        return res.status(409).json({ message: "This account changed. Please try again." });
      }
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "This Google account is already linked. Please try signing in again." });
      }
      throw error;
    }
    return res.json({ token: makeToken(user.id), user: publicUser(user) });
  }

  if (role !== "landlord" && role !== "tenant") {
    return res.status(409).json({
      code: "ROLE_REQUIRED",
      message: "Register first and choose Landlord or Tenant.",
    });
  }

  let result;
  try {
    [result] = await pool.execute(
      "INSERT INTO users (full_name, username, email, password_hash, google_id, role) VALUES (?, NULL, ?, NULL, ?, ?)",
      [name, email, profile.sub, role]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Account already exists. Please try signing in." });
    }
    throw error;
  }

  const user = { id: result.insertId, full_name: name, username: null, email, role };
  res.status(201).json({ token: makeToken(user.id), user });
});

router.get("/me", requireAuth, async (req, res) => {
  const [profiles] = await pool.execute('SELECT photo FROM user_profiles WHERE user_id=?', [req.user.id]);
  res.json({ user: { ...req.user, photo: profiles[0]?.photo || null } });
});

module.exports = router;
