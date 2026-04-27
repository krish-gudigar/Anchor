// ==================== TASK CONTROLLER ====================
const { dbAll, dbGet, dbRun } = require('../models/database');
const { genId } = require('../utils/helpers');

function mapTask(t) {
    return {
        id: t.id,
        patientId: t.patient_id,
        title: t.title,
        description: t.description,
        date: t.date,
        time: t.time,
        status: t.status,
        notified: !!t.notified,
    };
}

async function getTasks(req, res, next) {
    try {
        const tasks = dbAll('SELECT * FROM tasks WHERE patient_id = ?', [req.params.patientId]);
        res.json({ tasks: tasks.map(mapTask) });
    } catch (err) {
        next(err);
    }
}

async function addTask(req, res, next) {
    try {
        const { patientId, title, description, date, time } = req.body;

        const id = genId('TSK');
        dbRun(
            `INSERT INTO tasks (id, patient_id, title, description, date, time) VALUES (?, ?, ?, ?, ?, ?)`,
            [id, patientId, title, description || '', date, time]
        );

        const task = dbGet('SELECT * FROM tasks WHERE id = ?', [id]);
        res.status(201).json({ task: mapTask(task) });
    } catch (err) {
        next(err);
    }
}

async function toggleTask(req, res, next) {
    try {
        const task = dbGet('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
        if (!task) return res.status(404).json({ error: 'Task not found.' });

        const newStatus = task.status === 'done' ? 'pending' : 'done';
        dbRun('UPDATE tasks SET status = ? WHERE id = ?', [newStatus, req.params.id]);

        res.json({ task: { ...mapTask(task), status: newStatus } });
    } catch (err) {
        next(err);
    }
}

async function deleteTask(req, res, next) {
    try {
        dbRun('DELETE FROM tasks WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}

async function notifyTask(req, res, next) {
    try {
        dbRun('UPDATE tasks SET notified = 1 WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}

module.exports = { getTasks, addTask, toggleTask, deleteTask, notifyTask };
