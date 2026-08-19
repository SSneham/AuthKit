const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');
const { sha256 } = require('../utils/hash');

function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_TTL, algorithm: 'HS256' }
  );
}

async function issueRefreshToken(userId, req, familyId) {
  const rawToken = crypto.randomBytes(64).toString('hex');
  const tokenHash = sha256(rawToken);
  const ttlDays = Number(process.env.REFRESH_TOKEN_TTL_DAYS);
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
  const newFamilyId = familyId || crypto.randomUUID();

  const result = await db.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [userId, tokenHash, newFamilyId, expiresAt, req.ip, req.headers['user-agent']]
  );

  return { rawToken, id: result.rows[0].id, familyId: newFamilyId };
}

module.exports = { signAccessToken, issueRefreshToken };
