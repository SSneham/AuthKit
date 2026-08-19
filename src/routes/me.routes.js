const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/auth');
const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
  const result = await db.query('SELECT id, email, created_at FROM users WHERE id = $1', [req.user.id]);
  res.json(result.rows[0]);
}));

module.exports = router;
