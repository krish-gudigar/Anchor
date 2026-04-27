// ==================== AUTH CONTROLLER ====================
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { config } = require('../config');
const { dbGet, dbRun } = require('../models/database');
const { genId, userToPublic } = require('../utils/helpers');

async function signup(req, res, next) {
    try {
        const { name, email, password, role, place, relation, phone, age } = req.body;

        const existing = dbGet('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
        if (existing) {
            return res.status(409).json({ error: 'Email already registered.' });
        }

        const id = genId('ANC');
        const passwordHash = bcrypt.hashSync(password, 10);
        const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

        dbRun(
            `INSERT INTO users (id, name, email, password_hash, role, place, relation, phone, age, photo_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, name, email.toLowerCase(), passwordHash, role, place || 'Home', relation || '', phone || '', age || '', photoUrl]
        );

        const user = dbGet('SELECT * FROM users WHERE id = ?', [id]);
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            config.jwtSecret,
            { expiresIn: config.jwtExpiresIn }
        );

        res.status(201).json({ token, user: userToPublic(user) });
    } catch (err) {
        next(err);
    }
}

async function login(req, res, next) {
    try {
        const { email, password, role } = req.body;

        const user = dbGet('SELECT * FROM users WHERE email = ? AND role = ?', [email.toLowerCase(), role]);
        if (!user || !bcrypt.compareSync(password, user.password_hash)) {
            return res.status(401).json({ error: 'Invalid email, password, or role.' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            config.jwtSecret,
            { expiresIn: config.jwtExpiresIn }
        );

        res.json({ token, user: userToPublic(user) });
    } catch (err) {
        next(err);
    }
}

async function me(req, res, next) {
    try {
        const user = dbGet('SELECT * FROM users WHERE id = ?', [req.user.id]);
        if (!user) return res.status(404).json({ error: 'User not found.' });
        res.json({ user: userToPublic(user) });
    } catch (err) {
        next(err);
    }
}

module.exports = { signup, login, me };
