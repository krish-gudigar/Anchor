// ==================== VOICE MEMORY ROUTES ====================
const { Router } = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authMiddleware } = require('../middleware/auth');
const ctrl = require('../controllers/voiceMemoryController');

const router = Router();

// Setup multer for audio uploads
const voiceDir = path.join(__dirname, '..', '..', 'uploads', 'voice-journals');
if (!fs.existsSync(voiceDir)) fs.mkdirSync(voiceDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, voiceDir),
    filename: (req, file, cb) => {
        const ext = file.originalname.split('.').pop() || 'webm';
        cb(null, `voice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    fileFilter: (req, file, cb) => {
        // Accept audio files
        if (file.mimetype.startsWith('audio/')) {
            cb(null, true);
        } else {
            cb(new Error('Only audio files are allowed'), false);
        }
    },
});

// Routes — save accepts multipart form with optional audio
router.post('/save',              authMiddleware, upload.single('audio'), ctrl.saveVoiceMemory);
router.get('/:patientId/search', authMiddleware, ctrl.searchVoiceMemories);
router.get('/:patientId',        authMiddleware, ctrl.getVoiceMemories);
router.delete('/:id',            authMiddleware, ctrl.deleteVoiceMemory);

module.exports = router;
