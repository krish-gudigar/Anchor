// ==================== USER CONTROLLER ====================
const { dbGet, dbRun } = require('../models/database');
const { userToPublic } = require('../utils/helpers');

async function linkPatient(req, res, next) {
    try {
        const { patientId } = req.body;

        const patient = dbGet('SELECT * FROM users WHERE id = ? AND role = ?', [patientId, 'patient']);
        if (!patient) return res.status(404).json({ error: 'No patient found with this ID.' });

        dbRun('UPDATE users SET linked_patient_id = ? WHERE id = ?', [patientId, req.user.id]);

        const updatedUser = dbGet('SELECT * FROM users WHERE id = ?', [req.user.id]);
        res.json({ user: userToPublic(updatedUser), patient: userToPublic(patient) });
    } catch (err) {
        next(err);
    }
}

module.exports = { linkPatient };
