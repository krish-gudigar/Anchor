// ==================== COGNITIVE & DAILY CHALLENGE ROUTES ====================
const { Router } = require('express');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { recordCognitiveSchema, completeChallengeSchema } = require('../models/schemas');
const ctrl = require('../controllers/cognitiveController');

const router = Router();

// Cognitive performance
router.post('/record',             authMiddleware, validate(recordCognitiveSchema), ctrl.recordSession);
router.get('/summary/:patientId',  authMiddleware, ctrl.getSummary);
router.get('/:patientId/:type',    authMiddleware, ctrl.getPerformance);

// Daily challenges
const challengesRouter = Router();
challengesRouter.get('/:patientId/today',      authMiddleware, ctrl.getTodayChallenges);
challengesRouter.post('/:patientId/complete',  authMiddleware, validate(completeChallengeSchema), ctrl.completeChallenge);
challengesRouter.get('/:patientId/streak',     authMiddleware, ctrl.getStreak);

module.exports = { cognitiveRouter: router, challengesRouter };
