// ==================== VALIDATION SCHEMAS (Joi) ====================
const Joi = require('joi');

// ---- Auth ----
const signupSchema = Joi.object({
    name: Joi.string().trim().min(1).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(128).required(),
    role: Joi.string().valid('patient', 'caregiver').required(),
    place: Joi.string().trim().max(200).default('Home'),
    relation: Joi.string().trim().max(100).default(''),
    phone: Joi.string().trim().max(20).default(''),
    age: Joi.alternatives().try(Joi.string(), Joi.number()).default(''),
});

const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
    role: Joi.string().valid('patient', 'caregiver').required(),
});

// ---- Users ----
const linkPatientSchema = Joi.object({
    patientId: Joi.string().trim().required(),
});

// ---- Relatives ----
const addRelativeSchema = Joi.object({
    patientId: Joi.string().trim().required(),
    name: Joi.string().trim().min(1).max(100).required(),
    relation: Joi.string().trim().min(1).max(100).required(),
    age: Joi.alternatives().try(Joi.string(), Joi.number()).default(''),
    phone: Joi.string().trim().max(20).default(''),
});

// ---- Memories ----
const addMemorySchema = Joi.object({
    relativeId: Joi.string().trim().required(),
    text: Joi.string().trim().min(1).max(1000).required(),
});

// ---- Tasks ----
const addTaskSchema = Joi.object({
    patientId: Joi.string().trim().required(),
    title: Joi.string().trim().min(1).max(200).required(),
    description: Joi.string().trim().max(1000).default(''),
    date: Joi.string().trim().required(), // YYYY-MM-DD
    time: Joi.string().trim().required(), // HH:mm
});

// ---- Reports ----
const addReportSchema = Joi.object({
    patientId: Joi.string().trim().required(),
    date: Joi.string().trim().required(),
    category: Joi.string().valid('Medical', 'Behavioral', 'Cognitive', 'General').required(),
    notes: Joi.string().trim().max(5000).default(''),
});

// ---- Cognitive ----
const recordCognitiveSchema = Joi.object({
    patientId: Joi.string().trim().required(),
    exerciseType: Joi.string().valid(
        'word-recall', 'story-recall', 'name-face',
        'pattern-recall', 'sequence-sort', 'speed-match'
    ).required(),
    sessionData: Joi.object({
        score: Joi.number().required(),
        total: Joi.number().required(),
        responseTimeMs: Joi.number().optional(),
        mistakes: Joi.array().optional(),
    }).required(),
});

// ---- Daily Challenges ----
const completeChallengeSchema = Joi.object({
    challengeIndex: Joi.number().integer().min(0).required(),
    score: Joi.number().required(),
});

// ---- Voice Memories ----
const saveVoiceMemorySchema = Joi.object({
    patientId: Joi.string().trim().required(),
    rawText: Joi.string().trim().min(1).max(10000).required(),
});

module.exports = {
    signupSchema,
    loginSchema,
    linkPatientSchema,
    addRelativeSchema,
    addMemorySchema,
    addTaskSchema,
    addReportSchema,
    recordCognitiveSchema,
    completeChallengeSchema,
    saveVoiceMemorySchema,
};
