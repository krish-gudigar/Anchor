// ==================== REPORT ROUTES ====================
const { Router } = require('express');
const multer = require('multer');
const path = require('path');
const { config } = require('../config');
const { authMiddleware } = require('../middleware/auth');
const ctrl = require('../controllers/reportController');

const router = Router();

// File upload config for report attachments
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, config.uploadsDir),
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, unique + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { fileSize: config.maxFileSize } });

router.get('/:patientId',   authMiddleware, ctrl.getReports);
router.post('/',             authMiddleware, upload.single('file'), ctrl.addReport);
router.delete('/:id',        authMiddleware, ctrl.deleteReport);

module.exports = router;
