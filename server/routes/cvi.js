// ==================== CVI ROUTES ====================
const { Router } = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authMiddleware } = require('../middleware/auth');
const ctrl = require('../controllers/cviController');

const router = Router();

// Multer for CVI audio uploads
const cviDir = path.join(__dirname, '..', '..', 'uploads', 'cvi-sessions');
if (!fs.existsSync(cviDir)) fs.mkdirSync(cviDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, cviDir),
    filename: (req, file, cb) => {
        const ext = file.originalname.split('.').pop() || 'webm';
        cb(null, `cvi-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('audio/')) cb(null, true);
        else cb(new Error('Only audio files'), false);
    },
});

router.get('/prompt',              authMiddleware, ctrl.getCVIPrompt);
router.post('/save',               authMiddleware, upload.single('audio'), ctrl.saveCVISession);
router.get('/:patientId/latest',   authMiddleware, ctrl.getLatestCVI);
router.get('/:patientId/warnings', authMiddleware, ctrl.getCVIWarnings);
router.get('/:patientId',          authMiddleware, ctrl.getCVISessions);

module.exports = router;
