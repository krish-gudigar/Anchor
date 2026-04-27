// ==================== RELATIVES & MEMORIES ROUTES ====================
const { Router } = require('express');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { addRelativeSchema, addMemorySchema } = require('../models/schemas');
const ctrl = require('../controllers/relativeController');

const router = Router();

// Relatives
router.get('/:patientId',   authMiddleware, ctrl.getRelatives);
router.post('/',             authMiddleware, validate(addRelativeSchema), ctrl.addRelative);
router.delete('/:id',        authMiddleware, ctrl.deleteRelative);

// Memories (nested under /api/memories in app.js)
const memoriesRouter = Router();
memoriesRouter.get('/:relativeId',  authMiddleware, ctrl.getMemories);
memoriesRouter.post('/',            authMiddleware, validate(addMemorySchema), ctrl.addMemory);
memoriesRouter.delete('/:id',       authMiddleware, ctrl.deleteMemory);

module.exports = { relativesRouter: router, memoriesRouter };
