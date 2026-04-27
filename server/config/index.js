// ==================== CONFIGURATION ====================
require('dotenv').config();
const path = require('path');

const config = {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT, 10) || 3000,

    // JWT
    jwtSecret: process.env.JWT_SECRET || 'anchor-fallback-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

    // Database
    dbPath: path.join(__dirname, '..', '..', 'anchor.db'),

    // File uploads
    uploadsDir: path.join(__dirname, '..', '..', 'uploads'),
    maxFileSize: 10 * 1024 * 1024, // 10 MB

    // Logging
    logLevel: process.env.LOG_LEVEL || 'info',
    logsDir: path.join(__dirname, '..', '..', 'logs'),

    // CORS
    corsOrigins: process.env.CORS_ORIGINS
        ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
        : ['http://localhost:3000'],

    // Rate Limiting
    rateLimit: {
        windowMs: 15 * 60 * 1000,  // 15 minutes
        max: 100,                    // 100 requests per window
    },
    authRateLimit: {
        windowMs: 15 * 60 * 1000,
        max: 10,                     // 10 auth attempts per window
    },
};

// ---- Startup Validation ----
function validateConfig() {
    const warnings = [];

    if (config.env === 'production' && config.jwtSecret === 'anchor-fallback-secret') {
        throw new Error('FATAL: JWT_SECRET must be set in production. Do not use the default fallback.');
    }
    if (config.jwtSecret === 'anchor-fallback-secret') {
        warnings.push('⚠️  Using default JWT_SECRET — set a strong secret in .env for production.');
    }
    if (!process.env.JWT_SECRET) {
        warnings.push('⚠️  JWT_SECRET not set in environment — using fallback.');
    }

    return warnings;
}

module.exports = { config, validateConfig };
