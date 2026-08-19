const bcrypt = require('bcrypt');
const db = require('../config/db');
const { sha256 } = require('../utils/hash');
const { signAccessToken, issueRefreshToken } = require('../services/token.service');

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/auth',
  maxAge: Number(process.env.REFRESH_TOKEN_TTL_DAYS) * 24 * 60 * 60 * 1000,
};

async function signup(req, res) {
  const { email, password } = req.body;
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Email and a password of at least 8 characters are required' });
  }

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await db.query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at',
    [email, passwordHash]
  );

  res.status(201).json(result.rows[0]);
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user) {
    await bcrypt.hash(password, 12);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const accessToken = signAccessToken(user);
  const { rawToken } = await issueRefreshToken(user.id, req);

  res.cookie('refreshToken', rawToken, REFRESH_COOKIE_OPTIONS);
  res.json({ accessToken, user: { id: user.id, email: user.email } });
}

async function refresh(req, res) {
  const rawToken = req.cookies.refreshToken;
  if (!rawToken) return res.status(401).json({ error: 'No refresh token provided' });

  const tokenHash = sha256(rawToken);
  const stored = await db.query('SELECT * FROM refresh_tokens WHERE token_hash = $1', [tokenHash]);
  const record = stored.rows[0];

  if (!record || record.expires_at < new Date()) {
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }

  if (record.revoked_at) {
    await db.query('UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1', [record.family_id]);
    res.clearCookie('refreshToken', { path: '/api/auth' });
    return res.status(401).json({ error: 'Token reuse detected, all sessions revoked' });
  }

  const userResult = await db.query('SELECT * FROM users WHERE id = $1', [record.user_id]);
  const user = userResult.rows[0];

  const { rawToken: newRawToken, id: newId } = await issueRefreshToken(user.id, req, record.family_id);
  await db.query('UPDATE refresh_tokens SET revoked_at = now(), replaced_by = $1 WHERE id = $2', [newId, record.id]);

  const accessToken = signAccessToken(user);
  res.cookie('refreshToken', newRawToken, REFRESH_COOKIE_OPTIONS);
  res.json({ accessToken });
}

async function logout(req, res) {
  const rawToken = req.cookies.refreshToken;
  if (rawToken) {
    const tokenHash = sha256(rawToken);
    await db.query('UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1', [tokenHash]);
  }
  res.clearCookie('refreshToken', { path: '/api/auth' });
  res.status(204).send();
}

module.exports = { signup, login, refresh, logout };
