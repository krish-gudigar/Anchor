// ==================== SOS ROUTES ====================
const { Router } = require('express');
const { authMiddleware } = require('../middleware/auth');
const ctrl = require('../controllers/sosController');

const router = Router();

router.post('/',              authMiddleware, ctrl.triggerSOS);
router.get('/:patientId',    authMiddleware, ctrl.getAlerts);
router.put('/:patientId/dismiss', authMiddleware, ctrl.dismissAlerts);

module.exports = router;
