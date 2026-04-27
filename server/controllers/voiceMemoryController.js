// ==================== VOICE MEMORY CONTROLLER ====================
const { dbAll, dbGet, dbRun } = require('../models/database');
const { genId } = require('../utils/helpers');
const { processText } = require('../utils/nlpProcessor');
const fs = require('fs');
const path = require('path');

/**
 * POST /api/voice-memories/save
 * Save a voice memory with audio file + NLP-extracted entities.
 * Auto-adds detected people (name+relation) to relatives if not duplicate.
 */
async function saveVoiceMemory(req, res, next) {
    try {
        const { patientId, rawText } = req.body;

        if (!patientId || !rawText) {
            return res.status(400).json({ error: 'patientId and rawText are required' });
        }

        // Run NLP extraction
        const extracted = processText(rawText);
        const id = genId('VM');
        const date = new Date().toISOString().split('T')[0];

        // Handle audio file if uploaded
        let audioPath = null;
        if (req.file) {
            audioPath = `/uploads/voice-journals/${req.file.filename}`;
        }

        dbRun(
            `INSERT INTO voice_memories (id, patient_id, date, raw_text, people, activity, emotion, audio_path)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                patientId,
                date,
                rawText,
                JSON.stringify(extracted.people),
                extracted.activity,
                extracted.emotions.join(', '),
                audioPath,
            ]
        );

        // Auto-add detected people with relations to relatives
        const addedPeople = [];
        if (extracted.peopleWithRelations && extracted.peopleWithRelations.length > 0) {
            for (const person of extracted.peopleWithRelations) {
                // Check if already exists (case-insensitive name match)
                const existing = dbGet(
                    `SELECT id FROM relatives WHERE patient_id = ? AND LOWER(name) = LOWER(?)`,
                    [patientId, person.name]
                );

                if (!existing) {
                    const relId = genId('REL');
                    dbRun(
                        `INSERT INTO relatives (id, patient_id, name, relation, source) VALUES (?, ?, ?, ?, ?)`,
                        [relId, patientId, person.name, person.relation, 'voice-journal']
                    );

                    // Add the activity as a memory for this relative
                    if (extracted.activity) {
                        const memId = genId('MEM');
                        dbRun(
                            `INSERT INTO memories (id, relative_id, text) VALUES (?, ?, ?)`,
                            [memId, relId, `Detected from voice journal: ${extracted.activity} (${date})`]
                        );
                    }

                    addedPeople.push({ name: person.name, relation: person.relation });
                }
            }
        }

        const memory = {
            id,
            patientId,
            date,
            rawText,
            people: extracted.people,
            activity: extracted.activity,
            emotion: extracted.emotions.join(', '),
            audioPath,
            addedPeople,
        };

        res.status(201).json({ memory });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/voice-memories/:patientId
 * Get all voice memories for a patient, newest first.
 */
async function getVoiceMemories(req, res, next) {
    try {
        const { patientId } = req.params;
        const rows = dbAll(
            `SELECT * FROM voice_memories WHERE patient_id = ? ORDER BY created_at DESC`,
            [patientId]
        );

        const memories = rows.map(r => ({
            id: r.id,
            patientId: r.patient_id,
            date: r.date,
            rawText: r.raw_text,
            people: JSON.parse(r.people || '[]'),
            activity: r.activity,
            emotion: r.emotion,
            audioPath: r.audio_path || null,
            createdAt: r.created_at,
        }));

        res.json({ memories });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/voice-memories/:patientId/search?q=keyword
 * Search voice memories by person, emotion, or keyword.
 */
async function searchVoiceMemories(req, res, next) {
    try {
        const { patientId } = req.params;
        const query = (req.query.q || '').trim().toLowerCase();

        if (!query) {
            return res.json({ memories: [] });
        }

        const rows = dbAll(
            `SELECT * FROM voice_memories 
             WHERE patient_id = ? 
               AND (LOWER(raw_text) LIKE ? OR LOWER(people) LIKE ? OR LOWER(emotion) LIKE ? OR LOWER(activity) LIKE ?)
             ORDER BY created_at DESC`,
            [patientId, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`]
        );

        const memories = rows.map(r => ({
            id: r.id,
            patientId: r.patient_id,
            date: r.date,
            rawText: r.raw_text,
            people: JSON.parse(r.people || '[]'),
            activity: r.activity,
            emotion: r.emotion,
            audioPath: r.audio_path || null,
            createdAt: r.created_at,
        }));

        res.json({ memories });
    } catch (err) {
        next(err);
    }
}

/**
 * DELETE /api/voice-memories/:id
 * Delete a voice memory and its audio file.
 */
async function deleteVoiceMemory(req, res, next) {
    try {
        const { id } = req.params;
        
        // Get audio path before deleting
        const memory = dbGet(`SELECT audio_path FROM voice_memories WHERE id = ?`, [id]);
        
        dbRun(`DELETE FROM voice_memories WHERE id = ?`, [id]);
        
        // Delete audio file if it exists
        if (memory && memory.audio_path) {
            const fullPath = path.join(__dirname, '..', '..', memory.audio_path);
            try { fs.unlinkSync(fullPath); } catch(e) { /* file may not exist */ }
        }
        
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}

module.exports = { saveVoiceMemory, getVoiceMemories, searchVoiceMemories, deleteVoiceMemory };
