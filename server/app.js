// ==================== ANCHOR — Express App Assembly ====================
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const { config } = require('./config');
const { generalLimiter } = require('./middleware/rateLimiter');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Route modules
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const { relativesRouter, memoriesRouter } = require('./routes/relatives');
const taskRoutes = require('./routes/tasks');
const reportRoutes = require('./routes/reports');
const sosRoutes = require('./routes/sos');
const { cognitiveRouter, challengesRouter } = require('./routes/cognitive');
const voiceMemoryRoutes = require('./routes/voiceMemories');
const cviRoutes = require('./routes/cvi');

// ==================== CREATE APP ====================
const app = express();

// ==================== SECURITY MIDDLEWARE ====================
app.use(helmet({
    contentSecurityPolicy: false, // Allow inline scripts for the SPA frontend
    crossOriginEmbedderPolicy: false,
}));

// ==================== CORS ====================
app.use(cors({
    origin: config.env === 'production' ? config.corsOrigins : '*',
    credentials: true,
}));

// ==================== COMPRESSION ====================
app.use(compression());

// ==================== RATE LIMITING ====================
app.use('/api/', generalLimiter);

// ==================== BODY PARSING ====================
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ==================== REQUEST LOGGING ====================
if (config.env !== 'test') {
    app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));
}

// ==================== STATIC FILES ====================
const ROOT_DIR = path.join(__dirname, '..');
const UPLOADS_DIR = config.uploadsDir;
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.use(express.static(ROOT_DIR));
app.use('/uploads', express.static(UPLOADS_DIR));

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: Math.round(process.uptime()),
        environment: config.env,
    });
});

// ==================== API ROUTES ====================
app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/relatives',  relativesRouter);
app.use('/api/memories',   memoriesRouter);
app.use('/api/tasks',      taskRoutes);
app.use('/api/reports',    reportRoutes);
app.use('/api/sos',        sosRoutes);
app.use('/api/cognitive',  cognitiveRouter);
app.use('/api/challenges', challengesRouter);
app.use('/api/voice-memories', voiceMemoryRoutes);
app.use('/api/cvi', cviRoutes);

// ==================== 404 FOR API ROUTES ====================
app.use(notFoundHandler);

// ==================== SPA CATCH-ALL ====================
app.get('*', (req, res) => {
    res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

// ==================== ERROR HANDLER (must be last) ====================
app.use(errorHandler);

module.exports = app;
