// ==================== RATE LIMITER ====================
const rateLimit = require('express-rate-limit');
const { config } = require('../config');

/**
 * General API rate limiter — 100 requests per 15 minutes per IP.
 */
const generalLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
});

/**
 * Auth-specific rate limiter — 10 requests per 15 minutes per IP.
 * Prevents brute-force login/signup attempts.
 */
const authLimiter = rateLimit({
    windowMs: config.authRateLimit.windowMs,
    max: config.authRateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again later.' },
});

module.exports = { generalLimiter, authLimiter };
