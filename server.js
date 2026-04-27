// ==================== ANCHOR — Server Entry Point ====================
const app = require('./server/app');
const { config, validateConfig } = require('./server/config');
const { initDB, closeDB } = require('./server/models/database');

// ---- Validate configuration ----
const warnings = validateConfig();
warnings.forEach(w => console.warn(w));

// ---- Graceful shutdown ----
function gracefulShutdown(signal) {
    console.log(`\n  ⚓ Received ${signal}. Shutting down gracefully...`);
    closeDB();
    process.exit(0);
}
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ---- Start server ----
initDB().then(() => {
    app.listen(config.port, () => {
        console.log(`\n  ⚓ Anchor server running at http://localhost:${config.port}`);
        console.log(`  📦 Environment: ${config.env}`);
        console.log(`  🗄️  Database: ${config.dbPath}\n`);
    });
}).catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
});
