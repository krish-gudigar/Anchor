// ==================== CVI CONTROLLER ====================
const { dbAll, dbGet, dbRun } = require('../models/database');
const { genId } = require('../utils/helpers');
const { analyzeCVI, getDailyPrompt } = require('../utils/cviAnalyzer');

/**
 * GET /api/cvi/prompt
 * Get today's daily prompt.
 */
async function getCVIPrompt(req, res, next) {
    try {
        res.json({ prompt: getDailyPrompt() });
    } catch (err) {
        next(err);
    }
}

/**
 * POST /api/cvi/save
 * Save a CVI session with auto-analysis.
 */
async function saveCVISession(req, res, next) {
    try {
        const { patientId, rawText, durationSeconds, prompt } = req.body;

        if (!patientId || !rawText) {
            return res.status(400).json({ error: 'patientId and rawText are required' });
        }

        const duration = parseInt(durationSeconds) || 60;

        // Run CVI analysis
        const { features, cviScore, warnings } = analyzeCVI(rawText, duration);

        const id = genId('CVI');
        const date = new Date().toISOString().split('T')[0];

        // Handle audio file
        let audioPath = null;
        if (req.file) {
            audioPath = `/uploads/cvi-sessions/${req.file.filename}`;
        }

        dbRun(
            `INSERT OR REPLACE INTO cvi_sessions 
             (id, patient_id, date, prompt, raw_text, duration_seconds, features_json, cvi_score, audio_path)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id, patientId, date,
                prompt || getDailyPrompt(),
                rawText, duration,
                JSON.stringify(features),
                cviScore,
                audioPath,
            ]
        );

        res.status(201).json({
            session: {
                id, patientId, date, cviScore,
                features, warnings, audioPath,
            }
        });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/cvi/:patientId
 * Get all CVI sessions for trend tracking (newest first).
 */
async function getCVISessions(req, res, next) {
    try {
        const { patientId } = req.params;
        const rows = dbAll(
            `SELECT * FROM cvi_sessions WHERE patient_id = ? ORDER BY date DESC LIMIT 90`,
            [patientId]
        );

        const sessions = rows.map(r => ({
            id: r.id,
            date: r.date,
            prompt: r.prompt,
            rawText: r.raw_text,
            durationSeconds: r.duration_seconds,
            features: JSON.parse(r.features_json || '{}'),
            cviScore: r.cvi_score,
            audioPath: r.audio_path,
        }));

        res.json({ sessions });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/cvi/:patientId/latest
 * Check if today's session is already completed.
 */
async function getLatestCVI(req, res, next) {
    try {
        const { patientId } = req.params;
        const today = new Date().toISOString().split('T')[0];

        const row = dbGet(
            `SELECT * FROM cvi_sessions WHERE patient_id = ? AND date = ?`,
            [patientId, today]
        );

        if (row) {
            res.json({
                completed: true,
                session: {
                    id: row.id,
                    date: row.date,
                    cviScore: row.cvi_score,
                    features: JSON.parse(row.features_json || '{}'),
                    audioPath: row.audio_path,
                }
            });
        } else {
            res.json({ completed: false, prompt: getDailyPrompt() });
        }
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/cvi/:patientId/warnings
 * Compare recent sessions to detect trend warnings.
 */
async function getCVIWarnings(req, res, next) {
    try {
        const { patientId } = req.params;
        const rows = dbAll(
            `SELECT cvi_score, features_json, date FROM cvi_sessions 
             WHERE patient_id = ? ORDER BY date DESC LIMIT 14`,
            [patientId]
        );

        const warnings = [];

        if (rows.length >= 3) {
            const recent3 = rows.slice(0, 3).map(r => r.cvi_score);
            const older = rows.slice(3).map(r => r.cvi_score);
            
            const recentAvg = recent3.reduce((a, b) => a + b, 0) / recent3.length;
            
            if (older.length > 0) {
                const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
                
                if (recentAvg < olderAvg - 10) {
                    warnings.push({ type: 'decline', message: `CVI score dropped from ${Math.round(olderAvg)} to ${Math.round(recentAvg)} average` });
                }
            }

            // Check specific feature trends
            const recentFeatures = rows.slice(0, 3).map(r => JSON.parse(r.features_json || '{}'));
            const olderFeatures = rows.slice(3).map(r => JSON.parse(r.features_json || '{}'));

            if (olderFeatures.length > 0) {
                const avgRecent = (key) => recentFeatures.reduce((s, f) => s + (f[key] || 0), 0) / recentFeatures.length;
                const avgOlder = (key) => olderFeatures.reduce((s, f) => s + (f[key] || 0), 0) / olderFeatures.length;

                if (avgRecent('fillerRatio') > avgOlder('fillerRatio') + 0.03)
                    warnings.push({ type: 'fillers', message: 'Increased hesitations and filler words compared to last week' });
                if (avgRecent('speechRate') < avgOlder('speechRate') - 15)
                    warnings.push({ type: 'speed', message: 'Speech rate has slowed down compared to last week' });
                if (avgRecent('vocabRichness') < avgOlder('vocabRichness') - 0.1)
                    warnings.push({ type: 'vocab', message: 'Reduced vocabulary diversity compared to last week' });
                if (avgRecent('sentenceScore') < avgOlder('sentenceScore') - 15)
                    warnings.push({ type: 'sentences', message: 'Reduced sentence complexity' });
                if (avgRecent('sequenceScore') < avgOlder('sequenceScore') - 15)
                    warnings.push({ type: 'sequence', message: 'Lower ability to sequence events' });
                if (avgRecent('entityScore') < avgOlder('entityScore') - 15)
                    warnings.push({ type: 'recall', message: 'Lower recall of daily events and people' });
            }
        }

        res.json({ warnings, sessionCount: rows.length });
    } catch (err) {
        next(err);
    }
}

module.exports = { getCVIPrompt, saveCVISession, getCVISessions, getLatestCVI, getCVIWarnings };
