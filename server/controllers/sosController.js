// ==================== SOS CONTROLLER ====================
const { dbAll, dbGet, dbRun } = require('../models/database');
const { genId } = require('../utils/helpers');

async function triggerSOS(req, res, next) {
    try {
        const user = dbGet('SELECT * FROM users WHERE id = ?', [req.user.id]);
        if (!user || user.role !== 'patient') {
            return res.status(403).json({ error: 'Only patients can trigger SOS.' });
        }

        const id = genId('SOS');
        const timestamp = new Date().toISOString();
        dbRun(
            `INSERT INTO sos_alerts (id, patient_id, patient_name, timestamp) VALUES (?, ?, ?, ?)`,
            [id, user.id, user.name, timestamp]
        );

        res.status(201).json({
            alert: { id, patientId: user.id, patientName: user.name, timestamp, seen: false }
        });
    } catch (err) {
        next(err);
    }
}

async function getAlerts(req, res, next) {
    try {
        const alerts = dbAll('SELECT * FROM sos_alerts WHERE patient_id = ? ORDER BY timestamp DESC', [req.params.patientId]);
        const mapped = alerts.map(a => ({
            id: a.id,
            patientId: a.patient_id,
            patientName: a.patient_name,
            timestamp: a.timestamp,
            seen: !!a.seen,
        }));
        res.json({ alerts: mapped });
    } catch (err) {
        next(err);
    }
}

async function dismissAlerts(req, res, next) {
    try {
        dbRun('UPDATE sos_alerts SET seen = 1 WHERE patient_id = ?', [req.params.patientId]);
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}

module.exports = { triggerSOS, getAlerts, dismissAlerts };
