// ==================== TASK ROUTES ====================
const { Router } = require('express');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { addTaskSchema } = require('../models/schemas');
const ctrl = require('../controllers/taskController');

const router = Router();

router.get('/:patientId',   authMiddleware, ctrl.getTasks);
router.post('/',             authMiddleware, validate(addTaskSchema), ctrl.addTask);
router.put('/:id/toggle',   authMiddleware, ctrl.toggleTask);
router.delete('/:id',        authMiddleware, ctrl.deleteTask);
router.put('/:id/notify',   authMiddleware, ctrl.notifyTask);

module.exports = router;
