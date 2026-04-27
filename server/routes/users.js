// ==================== USER ROUTES ====================
const { Router } = require('express');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { linkPatientSchema } = require('../models/schemas');
const userController = require('../controllers/userController');

const router = Router();

router.put('/link-patient', authMiddleware, validate(linkPatientSchema), userController.linkPatient);

module.exports = router;
