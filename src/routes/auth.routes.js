const express = require('express');
const router = express.Router();

const { signup, login, refresh, logout } = require('../controllers/auth.controller');
const { loginRateLimiter } = require('../middleware/rateLimiter');
const asyncHandler = require('../utils/asyncHandler');

router.post('/signup', asyncHandler(signup));
router.post('/login', loginRateLimiter, asyncHandler(login));
router.post('/refresh', asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));

module.exports = router;
