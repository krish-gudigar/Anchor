-- ============================================================
-- ANCHOR — PostgreSQL Database Schema
-- Run this on a fresh PostgreSQL database to create all tables.
-- ============================================================

-- Users table (patients & caregivers)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(12) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL CHECK (role IN ('patient', 'caregiver')),
    place VARCHAR(200) DEFAULT 'Home',
    relation VARCHAR(100) DEFAULT '',
    phone VARCHAR(20) DEFAULT '',
    age VARCHAR(10) DEFAULT '',
    photo_url TEXT DEFAULT NULL,
    linked_patient_id VARCHAR(12) DEFAULT NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_linked_patient ON users(linked_patient_id);

-- Relatives (family members of patients)
CREATE TABLE IF NOT EXISTS relatives (
    id VARCHAR(12) PRIMARY KEY,
    patient_id VARCHAR(12) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    relation VARCHAR(100) NOT NULL,
    age VARCHAR(10) DEFAULT '',
    phone VARCHAR(20) DEFAULT '',
    photo_url TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_relatives_patient ON relatives(patient_id);

-- Memories (associated with relatives)
CREATE TABLE IF NOT EXISTS memories (
    id VARCHAR(12) PRIMARY KEY,
    relative_id VARCHAR(12) NOT NULL REFERENCES relatives(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_memories_relative ON memories(relative_id);

-- Tasks (reminders for patients)
CREATE TABLE IF NOT EXISTS tasks (
    id VARCHAR(12) PRIMARY KEY,
    patient_id VARCHAR(12) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT DEFAULT '',
    date DATE NOT NULL,
    time TIME NOT NULL,
    status VARCHAR(10) DEFAULT 'pending' CHECK (status IN ('pending', 'done')),
    notified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_tasks_patient ON tasks(patient_id);
CREATE INDEX idx_tasks_date ON tasks(date);
CREATE INDEX idx_tasks_patient_date ON tasks(patient_id, date);

-- Reports (health observations)
CREATE TABLE IF NOT EXISTS reports (
    id VARCHAR(12) PRIMARY KEY,
    patient_id VARCHAR(12) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    category VARCHAR(20) NOT NULL CHECK (category IN ('Medical', 'Behavioral', 'Cognitive', 'General')),
    notes TEXT DEFAULT '',
    file_path TEXT DEFAULT NULL,
    file_name VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_reports_patient ON reports(patient_id);
CREATE INDEX idx_reports_created ON reports(created_at);

-- SOS Alerts (emergency notifications)
CREATE TABLE IF NOT EXISTS sos_alerts (
    id VARCHAR(12) PRIMARY KEY,
    patient_id VARCHAR(12) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    patient_name VARCHAR(100) NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    seen BOOLEAN DEFAULT FALSE
);
CREATE INDEX idx_sos_patient ON sos_alerts(patient_id);
CREATE INDEX idx_sos_timestamp ON sos_alerts(timestamp);

-- Cognitive Performance (exercise tracking)
CREATE TABLE IF NOT EXISTS cognitive_perf (
    id SERIAL PRIMARY KEY,
    patient_id VARCHAR(12) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_type VARCHAR(30) NOT NULL,
    sessions_json JSONB DEFAULT '[]',
    current_difficulty INTEGER DEFAULT 1,
    trend VARCHAR(10) DEFAULT 'stable' CHECK (trend IN ('improving', 'declining', 'stable')),
    UNIQUE(patient_id, exercise_type)
);
CREATE INDEX idx_cognitive_patient ON cognitive_perf(patient_id);

-- Daily Challenges
CREATE TABLE IF NOT EXISTS daily_challenges (
    id VARCHAR(12) PRIMARY KEY,
    patient_id VARCHAR(12) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    challenges_json JSONB DEFAULT '[]',
    completed INTEGER DEFAULT 0,
    total INTEGER DEFAULT 3,
    streak INTEGER DEFAULT 0,
    UNIQUE(patient_id, date)
);
CREATE INDEX idx_challenges_patient_date ON daily_challenges(patient_id, date);
