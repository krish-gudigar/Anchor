// ==================== COGNITIVE CONTROLLER ====================
const { dbAll, dbGet, dbRun } = require('../models/database');
const { genId } = require('../utils/helpers');
const { calculateDifficulty, calculateTrend, generateDailyChallenges } = require('../utils/cognitive');

// ---- Performance Tracking ----

async function getPerformance(req, res, next) {
    try {
        const { patientId, type } = req.params;
        const perf = dbGet('SELECT * FROM cognitive_perf WHERE patient_id = ? AND exercise_type = ?', [patientId, type]);

        if (!perf) {
            return res.json({
                performance: {
                    patientId, exerciseType: type,
                    sessions: [], currentDifficulty: 1, trend: 'stable',
                }
            });
        }

        res.json({
            performance: {
                patientId: perf.patient_id,
                exerciseType: perf.exercise_type,
                sessions: JSON.parse(perf.sessions_json || '[]'),
                currentDifficulty: perf.current_difficulty,
                trend: perf.trend,
            }
        });
    } catch (err) {
        next(err);
    }
}

async function recordSession(req, res, next) {
    try {
        const { patientId, exerciseType, sessionData } = req.body;

        const perf = dbGet('SELECT * FROM cognitive_perf WHERE patient_id = ? AND exercise_type = ?', [patientId, exerciseType]);
        let sessions = [];
        let currentDifficulty = 1;

        if (perf) {
            sessions = JSON.parse(perf.sessions_json || '[]');
            currentDifficulty = perf.current_difficulty;
        }

        sessions.push({
            ...sessionData,
            date: new Date().toISOString(),
            difficulty: currentDifficulty,
        });

        // Keep only last 30 sessions
        if (sessions.length > 30) sessions = sessions.slice(-30);

        currentDifficulty = calculateDifficulty(sessions, currentDifficulty);
        const trend = calculateTrend(sessions);

        if (perf) {
            dbRun(
                `UPDATE cognitive_perf SET sessions_json = ?, current_difficulty = ?, trend = ?
                 WHERE patient_id = ? AND exercise_type = ?`,
                [JSON.stringify(sessions), currentDifficulty, trend, patientId, exerciseType]
            );
        } else {
            dbRun(
                `INSERT INTO cognitive_perf (patient_id, exercise_type, sessions_json, current_difficulty, trend)
                 VALUES (?, ?, ?, ?, ?)`,
                [patientId, exerciseType, JSON.stringify(sessions), currentDifficulty, trend]
            );
        }

        res.json({
            performance: { patientId, exerciseType, sessions, currentDifficulty, trend }
        });
    } catch (err) {
        next(err);
    }
}

async function getSummary(req, res, next) {
    try {
        const { patientId } = req.params;
        const types = ['word-recall', 'story-recall', 'name-face', 'pattern-recall', 'sequence-sort', 'speed-match'];
        const labels = ['Easy', 'Normal', 'Challenging', 'Expert'];

        const summary = types.map(type => {
            const perf = dbGet('SELECT * FROM cognitive_perf WHERE patient_id = ? AND exercise_type = ?', [patientId, type]);
            const sessions = perf ? JSON.parse(perf.sessions_json || '[]') : [];
            const difficulty = perf ? perf.current_difficulty : 1;
            const trend = perf ? perf.trend : 'stable';
            const label = labels[(difficulty || 1) - 1];

            return {
                type, difficulty, label, trend,
                totalSessions: sessions.length,
                lastScore: sessions.length ? `${sessions[sessions.length - 1].score}/${sessions[sessions.length - 1].total}` : '—',
                avgScore: sessions.length ? Math.round(sessions.reduce((s, r) => s + (r.score / r.total), 0) / sessions.length * 100) : 0,
            };
        });

        res.json({ summary });
    } catch (err) {
        next(err);
    }
}

// ---- Daily Challenges ----

async function getTodayChallenges(req, res, next) {
    try {
        const { patientId } = req.params;
        const today = new Date().toISOString().split('T')[0];

        let row = dbGet('SELECT * FROM daily_challenges WHERE patient_id = ? AND date = ?', [patientId, today]);

        if (!row) {
            const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
            const yesterdayRow = dbGet('SELECT * FROM daily_challenges WHERE patient_id = ? AND date = ?', [patientId, yesterday]);
            let streak = 0;
            if (yesterdayRow && yesterdayRow.completed >= yesterdayRow.total) {
                streak = (yesterdayRow.streak || 0) + 1;
            }

            const perfRows = dbAll('SELECT * FROM cognitive_perf WHERE patient_id = ?', [patientId]);
            const challenges = generateDailyChallenges(perfRows);
            const id = genId('DCH');
            dbRun(
                `INSERT INTO daily_challenges (id, patient_id, date, challenges_json, completed, total, streak) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [id, patientId, today, JSON.stringify(challenges), 0, challenges.length, streak]
            );
            row = dbGet('SELECT * FROM daily_challenges WHERE id = ?', [id]);
        }

        res.json({
            challenge: {
                id: row.id,
                patientId: row.patient_id,
                date: row.date,
                challenges: JSON.parse(row.challenges_json || '[]'),
                completed: row.completed,
                total: row.total,
                streak: row.streak,
            }
        });
    } catch (err) {
        next(err);
    }
}

async function completeChallenge(req, res, next) {
    try {
        const { patientId } = req.params;
        const { challengeIndex, score } = req.body;
        const today = new Date().toISOString().split('T')[0];

        const row = dbGet('SELECT * FROM daily_challenges WHERE patient_id = ? AND date = ?', [patientId, today]);
        if (!row) return res.status(404).json({ error: 'No challenges found for today.' });

        const challenges = JSON.parse(row.challenges_json || '[]');
        if (challengeIndex < 0 || challengeIndex >= challenges.length) {
            return res.status(400).json({ error: 'Invalid challenge index.' });
        }

        if (!challenges[challengeIndex].completed) {
            challenges[challengeIndex].completed = true;
            challenges[challengeIndex].score = score;
            const completedCount = challenges.filter(c => c.completed).length;
            let streak = row.streak;
            if (completedCount >= row.total) {
                streak = (row.streak || 0) + 1;
            }
            dbRun(
                `UPDATE daily_challenges SET challenges_json = ?, completed = ?, streak = ? WHERE id = ?`,
                [JSON.stringify(challenges), completedCount, streak, row.id]
            );
        }

        const updated = dbGet('SELECT * FROM daily_challenges WHERE id = ?', [row.id]);
        res.json({
            challenge: {
                id: updated.id,
                patientId: updated.patient_id,
                date: updated.date,
                challenges: JSON.parse(updated.challenges_json || '[]'),
                completed: updated.completed,
                total: updated.total,
                streak: updated.streak,
            }
        });
    } catch (err) {
        next(err);
    }
}

async function getStreak(req, res, next) {
    try {
        const { patientId } = req.params;
        const today = new Date().toISOString().split('T')[0];
        const row = dbGet('SELECT streak FROM daily_challenges WHERE patient_id = ? AND date = ?', [patientId, today]);
        res.json({ streak: row ? row.streak : 0 });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getPerformance,
    recordSession,
    getSummary,
    getTodayChallenges,
    completeChallenge,
    getStreak,
};
