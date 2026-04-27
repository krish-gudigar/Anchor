// ==================== DATABASE LAYER ====================
const initSqlJs = require('sql.js');
const fs = require('fs');
const { config } = require('../config');

let db = null;

/**
 * Initialize the database. Loads from existing file or creates a new one.
 */
async function initDB() {
    const SQL = await initSqlJs();

    if (fs.existsSync(config.dbPath)) {
        const fileBuffer = fs.readFileSync(config.dbPath);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }

    // Create tables
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('patient', 'caregiver')),
            place TEXT DEFAULT 'Home',
            relation TEXT DEFAULT '',
            phone TEXT DEFAULT '',
            age TEXT DEFAULT '',
            photo_url TEXT DEFAULT NULL,
            linked_patient_id TEXT DEFAULT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )
    `);

    // Migrations
    try { db.run(`ALTER TABLE users ADD COLUMN photo_url TEXT DEFAULT NULL`); } catch (e) { }

    db.run(`
        CREATE TABLE IF NOT EXISTS relatives (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            name TEXT NOT NULL,
            relation TEXT NOT NULL,
            age TEXT DEFAULT '',
            phone TEXT DEFAULT '',
            photo_url TEXT DEFAULT NULL,
            source TEXT DEFAULT 'manual',
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);
    try { db.run(`ALTER TABLE relatives ADD COLUMN photo_url TEXT DEFAULT NULL`); } catch (e) { }
    try { db.run(`ALTER TABLE relatives ADD COLUMN source TEXT DEFAULT 'manual'`); } catch (e) { }

    db.run(`
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            notified INTEGER DEFAULT 0,
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            date TEXT NOT NULL,
            category TEXT NOT NULL,
            notes TEXT DEFAULT '',
            file_path TEXT DEFAULT NULL,
            file_name TEXT DEFAULT NULL,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);
    try { db.run(`ALTER TABLE reports ADD COLUMN file_path TEXT DEFAULT NULL`); } catch (e) { }
    try { db.run(`ALTER TABLE reports ADD COLUMN file_name TEXT DEFAULT NULL`); } catch (e) { }

    db.run(`
        CREATE TABLE IF NOT EXISTS sos_alerts (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            patient_name TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            seen INTEGER DEFAULT 0,
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS memories (
            id TEXT PRIMARY KEY,
            relative_id TEXT NOT NULL,
            text TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (relative_id) REFERENCES relatives(id) ON DELETE CASCADE
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS cognitive_perf (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT NOT NULL,
            exercise_type TEXT NOT NULL,
            sessions_json TEXT DEFAULT '[]',
            current_difficulty INTEGER DEFAULT 1,
            trend TEXT DEFAULT 'stable',
            UNIQUE(patient_id, exercise_type),
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS daily_challenges (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            date TEXT NOT NULL,
            challenges_json TEXT DEFAULT '[]',
            completed INTEGER DEFAULT 0,
            total INTEGER DEFAULT 3,
            streak INTEGER DEFAULT 0,
            UNIQUE(patient_id, date),
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS voice_memories (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            date TEXT NOT NULL,
            raw_text TEXT NOT NULL,
            people TEXT DEFAULT '[]',
            activity TEXT DEFAULT '',
            emotion TEXT DEFAULT '',
            audio_path TEXT DEFAULT NULL,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);
    try { db.run(`ALTER TABLE voice_memories ADD COLUMN audio_path TEXT DEFAULT NULL`); } catch (e) { }

    db.run(`
        CREATE TABLE IF NOT EXISTS cvi_sessions (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL,
            date TEXT NOT NULL,
            prompt TEXT DEFAULT '',
            raw_text TEXT NOT NULL,
            duration_seconds INTEGER DEFAULT 60,
            features_json TEXT DEFAULT '{}',
            cvi_score INTEGER DEFAULT 0,
            audio_path TEXT DEFAULT NULL,
            created_at TEXT DEFAULT (datetime('now')),
            UNIQUE(patient_id, date),
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    saveDB();
}

/**
 * Persist the in-memory database to disk.
 */
function saveDB() {
    if (!db) return;
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(config.dbPath, buffer);
}

/**
 * Run a SELECT query and return all matching rows as objects.
 */
function dbAll(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
        rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
}

/**
 * Run a SELECT query and return the first matching row as an object (or null).
 */
function dbGet(sql, params = []) {
    const rows = dbAll(sql, params);
    return rows.length > 0 ? rows[0] : null;
}

/**
 * Run a write statement (INSERT, UPDATE, DELETE) and auto-save.
 */
function dbRun(sql, params = []) {
    db.run(sql, params);
    saveDB();
}

/**
 * Close the database connection gracefully.
 */
function closeDB() {
    if (db) {
        saveDB();
        db.close();
        db = null;
    }
}

module.exports = { initDB, dbAll, dbGet, dbRun, saveDB, closeDB };
