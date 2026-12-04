const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { hashSecret, matchesHash, makeRecoveryCode, normalizeRecoveryCode, makeResetToken, emailConfigured, sendResetEmail } = require('../services/password-recovery');

const router = express.Router();
const googleClient = new OAuth2Client();

router.get("/google-config", (_req, res) => {
  res.json({ clientId: process.env.GOOGLE_CLIENT_ID || null });
});

router.get('/recovery-config', (_req, res) => {
  res.json({ emailAvailable: emailConfigured() });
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

function makeToken(userId, authVersion = 0, remember = false) {
  return jwt.sign({ version: authVersion }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    issuer: "boardbuddy-records-v2",
    subject: String(userId),
    expiresIn: remember ? "30d" : "1d",
  });
}

async function issueRecoveryCodeIfMissing(userId) {
  const recoveryCode = makeRecoveryCode();
  const [result] = await pool.execute(
    'INSERT IGNORE INTO password_recovery (user_id, code_hash) VALUES (?, ?)',
    [userId, hashSecret(normalizeRecoveryCode(recoveryCode))]
  );
  return result.affectedRows === 1 ? recoveryCode : null;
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
  const recoveryCode = makeRecoveryCode();
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [result] = await db.execute(
      "INSERT INTO users (full_name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [name, normalizedUsername, normalizedEmail, passwordHash, role]
    );
    await db.execute('INSERT INTO password_recovery (user_id, code_hash) VALUES (?, ?)', [result.insertId, hashSecret(normalizeRecoveryCode(recoveryCode))]);
    await db.commit();
  } catch (error) {
    await db.rollback();
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Username or email is already registered." });
    }
    throw error;
  } finally {
    db.release();
  }

  res.status(201).json({ message: "Account created. Save your recovery code, then log in.", recoveryCode });
});

router.post('/recovery-code', requireAuth, async (req, res) => {
  const [rows] = await pool.execute('SELECT password_hash FROM users WHERE id=?', [req.user.id]);
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  if (rows[0]?.password_hash && !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
    return res.status(401).json({ message: 'Enter your current password to create a new recovery code.' });
  }
  const recoveryCode = makeRecoveryCode();
  await pool.execute('INSERT INTO password_recovery (user_id,code_hash) VALUES (?,?) ON DUPLICATE KEY UPDATE code_hash=VALUES(code_hash)', [req.user.id, hashSecret(normalizeRecoveryCode(recoveryCode))]);
  res.json({ message: 'Save this code. Your previous recovery code no longer works.', recoveryCode });
});

router.post('/forgot-password', async (req, res) => {
  const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase().replace(/^@(?=[^@]+$)/, '') : '';
  if (!identifier || identifier.length > 255) return res.status(400).json({ message: 'Enter your username or email.' });
  if (!emailConfigured()) return res.status(503).json({ message: 'Email reset is not set up yet. Use your recovery code.' });
  const message = 'If this account has an email address, a reset link will be sent.';
  const [rows] = await pool.execute('SELECT u.id,u.email,u.password_hash,(pr.last_email_sent_at > DATE_SUB(NOW(), INTERVAL 1 MINUTE)) AS too_soon FROM users u LEFT JOIN password_recovery pr ON pr.user_id=u.id WHERE u.username=? OR u.email=? LIMIT 1', [identifier, identifier]);
  const user = rows[0];
  if (!user?.email || !user.password_hash || user.too_soon) return res.json({ message });
  const token = makeResetToken();
  const tokenHash = hashSecret(token);
  await pool.execute('INSERT INTO password_recovery (user_id,email_token_hash,email_token_expires_at,last_email_sent_at) VALUES (?,?,DATE_ADD(NOW(), INTERVAL 30 MINUTE),NOW()) ON DUPLICATE KEY UPDATE email_token_hash=VALUES(email_token_hash),email_token_expires_at=VALUES(email_token_expires_at),last_email_sent_at=VALUES(last_email_sent_at)', [user.id, tokenHash]);
  try {
    await sendResetEmail(user.email, token);
  } catch {
    await pool.execute('UPDATE password_recovery SET email_token_hash=NULL,email_token_expires_at=NULL,last_email_sent_at=NULL WHERE user_id=? AND email_token_hash=?', [user.id, tokenHash]);
    return res.status(503).json({ message: 'The reset email could not be sent. Please try again later or use your recovery code.' });
  }
  res.json({ message });
});

router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body || {};
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) return res.status(400).json({ message: 'This reset link is invalid or expired.' });
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) return res.status(400).json({ message: 'Password must be at least 8 characters and at most 72 bytes.' });
  const tokenHash = hashSecret(token);
  const [matches] = await pool.execute('SELECT user_id FROM password_recovery WHERE email_token_hash=? AND email_token_expires_at>NOW() LIMIT 1', [tokenHash]);
  if (!matches.length) return res.status(400).json({ message: 'This reset link is invalid or expired.' });
  const passwordHash = await bcrypt.hash(password, 12);
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [rows] = await db.execute('SELECT user_id FROM password_recovery WHERE email_token_hash=? AND email_token_expires_at>NOW() FOR UPDATE', [tokenHash]);
    if (!rows.length) {
      await db.rollback();
      return res.status(400).json({ message: 'This reset link is invalid or expired.' });
    }
    await db.execute('UPDATE users SET password_hash=?,auth_version=auth_version+1 WHERE id=?', [passwordHash, rows[0].user_id]);
    await db.execute('UPDATE password_recovery SET code_hash=NULL,email_token_hash=NULL,email_token_expires_at=NULL WHERE user_id=?', [rows[0].user_id]);
    await db.commit();
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
  res.json({ message: 'Password updated. You can now log in.' });
});

router.post('/reset-with-code', async (req, res) => {
  const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase().replace(/^@(?=[^@]+$)/, '') : '';
  const code = normalizeRecoveryCode(req.body?.recoveryCode);
  const password = req.body?.password;
  if (!identifier || identifier.length > 255 || !/^[A-F0-9]{24}$/.test(code)) return res.status(400).json({ message: 'Check your username and recovery code.' });
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) return res.status(400).json({ message: 'Password must be at least 8 characters and at most 72 bytes.' });
  const [matches] = await pool.execute('SELECT pr.code_hash FROM users u JOIN password_recovery pr ON pr.user_id=u.id WHERE u.username=? OR u.email=? LIMIT 1', [identifier, identifier]);
  if (!matches.length || !matchesHash(code, matches[0].code_hash)) return res.status(400).json({ message: 'Check your username and recovery code.' });
  const passwordHash = await bcrypt.hash(password, 12);
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [rows] = await db.execute('SELECT u.id,pr.code_hash FROM users u JOIN password_recovery pr ON pr.user_id=u.id WHERE u.username=? OR u.email=? LIMIT 1 FOR UPDATE', [identifier, identifier]);
    if (!rows.length || !matchesHash(code, rows[0].code_hash)) {
      await db.rollback();
      return res.status(400).json({ message: 'Check your username and recovery code.' });
    }
    await db.execute('UPDATE users SET password_hash=?,auth_version=auth_version+1 WHERE id=?', [passwordHash, rows[0].id]);
    await db.execute('UPDATE password_recovery SET code_hash=NULL,email_token_hash=NULL,email_token_expires_at=NULL WHERE user_id=?', [rows[0].id]);
    await db.commit();
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
  res.json({ message: 'Password updated. Your recovery code was used and can no longer be used again. Log in to create a new one.' });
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
    "SELECT id, full_name, username, email, password_hash, auth_version, role FROM users WHERE email = ? OR username = ? LIMIT 1",
    [normalizedIdentifier, normalizedIdentifier]
  );
  const user = rows[0];
  if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Invalid username, email, or password." });
  }

  res.json({ token: makeToken(user.id, user.auth_version, req.body?.remember === true), user: publicUser(user) });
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
    "SELECT id, full_name, username, email, auth_version, role FROM users WHERE google_id = ? LIMIT 1",
    [profile.sub]
  );
  if (googleUsers.length > 0) {
    const user = googleUsers[0];
    const recoveryCode = await issueRecoveryCodeIfMissing(user.id);
    return res.json({ token: makeToken(user.id, user.auth_version, req.body?.remember === true), user: publicUser(user), ...(recoveryCode && { recoveryCode }) });
  }

  const [emailUsers] = await pool.execute(
    "SELECT id, full_name, username, email, google_id, auth_version, role FROM users WHERE email = ? LIMIT 1",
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
    const recoveryCode = await issueRecoveryCodeIfMissing(user.id);
    return res.json({ token: makeToken(user.id, user.auth_version, req.body?.remember === true), user: publicUser(user), ...(recoveryCode && { recoveryCode }) });
  }

  if (role !== "landlord" && role !== "tenant") {
    return res.status(409).json({
      code: "ROLE_REQUIRED",
      message: "Register first and choose Landlord or Tenant.",
    });
  }

  const recoveryCode = makeRecoveryCode();
  const db = await pool.getConnection();
  let result;
  try {
    await db.beginTransaction();
    [result] = await db.execute(
      "INSERT INTO users (full_name, username, email, password_hash, google_id, role) VALUES (?, NULL, ?, NULL, ?, ?)",
      [name, email, profile.sub, role]
    );
    await db.execute(
      'INSERT INTO password_recovery (user_id, code_hash) VALUES (?, ?)',
      [result.insertId, hashSecret(normalizeRecoveryCode(recoveryCode))]
    );
    await db.commit();
  } catch (error) {
    await db.rollback();
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Account already exists. Please try signing in." });
    }
    throw error;
  } finally {
    db.release();
  }

  const user = { id: result.insertId, full_name: name, username: null, email, role };
  res.status(201).json({ token: makeToken(user.id, 0, req.body?.remember === true), user, recoveryCode });
});

router.get("/me", requireAuth, async (req, res) => {
  const [profiles] = await pool.execute('SELECT photo FROM user_profiles WHERE user_id=?', [req.user.id]);
  res.json({ user: { ...req.user, photo: profiles[0]?.photo || null } });
});

module.exports = router;
