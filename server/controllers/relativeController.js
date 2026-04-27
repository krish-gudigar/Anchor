// ==================== RELATIVE CONTROLLER ====================
const { dbAll, dbGet, dbRun } = require('../models/database');
const { genId } = require('../utils/helpers');

async function getRelatives(req, res, next) {
    try {
        const relatives = dbAll('SELECT * FROM relatives WHERE patient_id = ?', [req.params.patientId]);
        const enriched = relatives.map(r => {
            const memories = dbAll('SELECT * FROM memories WHERE relative_id = ? ORDER BY created_at DESC', [r.id]);
            return { ...r, memories };
        });
        res.json({ relatives: enriched });
    } catch (err) {
        next(err);
    }
}

async function addRelative(req, res, next) {
    try {
        const { patientId, name, relation, age, phone } = req.body;

        const id = genId('REL');
        dbRun(
            `INSERT INTO relatives (id, patient_id, name, relation, age, phone) VALUES (?, ?, ?, ?, ?, ?)`,
            [id, patientId, name, relation, age || '', phone || '']
        );

        const relative = dbGet('SELECT * FROM relatives WHERE id = ?', [id]);
        res.status(201).json({ relative });
    } catch (err) {
        next(err);
    }
}

async function deleteRelative(req, res, next) {
    try {
        dbRun('DELETE FROM relatives WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}

// ---- Memories ----
async function getMemories(req, res, next) {
    try {
        const memories = dbAll('SELECT * FROM memories WHERE relative_id = ? ORDER BY created_at DESC', [req.params.relativeId]);
        res.json({ memories });
    } catch (err) {
        next(err);
    }
}

async function addMemory(req, res, next) {
    try {
        const { relativeId, text } = req.body;

        const id = genId('MEM');
        dbRun(
            `INSERT INTO memories (id, relative_id, text) VALUES (?, ?, ?)`,
            [id, relativeId, text]
        );

        const memory = dbGet('SELECT * FROM memories WHERE id = ?', [id]);
        res.status(201).json({ memory });
    } catch (err) {
        next(err);
    }
}

async function deleteMemory(req, res, next) {
    try {
        dbRun('DELETE FROM memories WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}

module.exports = { getRelatives, addRelative, deleteRelative, getMemories, addMemory, deleteMemory };
