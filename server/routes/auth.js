// ==================== AUTH ROUTES ====================
const { Router } = require('express');
const multer = require('multer');
const path = require('path');
const { config } = require('../config');
const { authMiddleware } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const authController = require('../controllers/authController');

const router = Router();

// File upload config for signup photos
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, config.uploadsDir),
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, unique + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { fileSize: config.maxFileSize } });

router.post('/signup', authLimiter, upload.single('photo'), authController.signup);
router.post('/login',  authLimiter, authController.login);
router.get('/me',      authMiddleware, authController.me);

module.exports = router;
