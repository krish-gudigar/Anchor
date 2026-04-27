// ==================== CENTRALIZED ERROR HANDLER ====================

/**
 * Custom application error with HTTP status code.
 */
class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * Express error-handling middleware.
 * Catches all errors and returns a consistent JSON response.
 * In production, stack traces are hidden from the client.
 */
function errorHandler(err, req, res, _next) {
    const statusCode = err.statusCode || 500;
    const isProduction = process.env.NODE_ENV === 'production';

    // Log the error
    if (statusCode >= 500) {
        console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
        if (!isProduction) console.error(err.stack);
    }

    res.status(statusCode).json({
        error: err.isOperational ? err.message : 'Internal server error',
        ...(isProduction ? {} : { stack: err.stack }),
    });
}

/**
 * Catch-all for 404 routes (placed before error handler).
 */
function notFoundHandler(req, res, next) {
    // If it's an API route, return 404 JSON
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(404).json({ error: 'Endpoint not found' });
    }
    // Otherwise let the SPA catch-all handle it
    next();
}

module.exports = { AppError, errorHandler, notFoundHandler };
