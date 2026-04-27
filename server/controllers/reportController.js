// ==================== REPORT CONTROLLER ====================
const fs = require('fs');
const path = require('path');
const { dbAll, dbGet, dbRun } = require('../models/database');
const { genId } = require('../utils/helpers');

function mapReport(r) {
    return {
        id: r.id,
        patientId: r.patient_id,
        date: r.date,
        category: r.category,
        notes: r.notes,
        createdAt: r.created_at,
        filePath: r.file_path || null,
        fileName: r.file_name || null,
    };
}

async function getReports(req, res, next) {
    try {
        const reports = dbAll('SELECT * FROM reports WHERE patient_id = ? ORDER BY created_at DESC', [req.params.patientId]);
        res.json({ reports: reports.map(mapReport) });
    } catch (err) {
        next(err);
    }
}

async function addReport(req, res, next) {
    try {
        const { patientId, date, category, notes } = req.body;

        const id = genId('RPT');
        const filePath = req.file ? `/uploads/${req.file.filename}` : null;
        const fileName = req.file ? req.file.originalname : null;

        dbRun(
            `INSERT INTO reports (id, patient_id, date, category, notes, file_path, file_name) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [id, patientId, date, category, notes || '', filePath, fileName]
        );

        const report = dbGet('SELECT * FROM reports WHERE id = ?', [id]);
        res.status(201).json({ report: mapReport(report) });
    } catch (err) {
        next(err);
    }
}

async function deleteReport(req, res, next) {
    try {
        const report = dbGet('SELECT file_path FROM reports WHERE id = ?', [req.params.id]);
        if (report && report.file_path) {
            const fullPath = path.join(__dirname, '..', '..', report.file_path);
            if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        }
        dbRun('DELETE FROM reports WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}

module.exports = { getReports, addReport, deleteReport };
