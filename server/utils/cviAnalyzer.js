// ==================== CVI ANALYZER — Rule-Based Speech & Language Analysis ====================
// Computes a Cognitive Voice Index (0–100) from transcript text and recording duration.

const FILLER_WORDS = new Set([
    'um', 'uh', 'uhh', 'umm', 'hmm', 'hm', 'er', 'ah', 'like',
    'you know', 'i mean', 'sort of', 'kind of', 'basically', 'actually',
    'right', 'okay', 'so', 'well', 'anyway'
]);

const TEMPORAL_MARKERS = new Set([
    'then', 'after', 'before', 'later', 'next', 'first', 'second',
    'finally', 'afterwards', 'earlier', 'morning', 'afternoon', 'evening',
    'night', 'today', 'yesterday', 'when', 'while', 'during', 'until',
    'since', 'meanwhile', 'subsequently'
]);

const EMOTION_WORDS = new Set([
    'happy', 'sad', 'angry', 'scared', 'worried', 'excited', 'glad',
    'upset', 'frustrated', 'grateful', 'thankful', 'loved', 'lonely',
    'confused', 'anxious', 'calm', 'peaceful', 'tired', 'nervous',
    'joyful', 'proud', 'afraid', 'hopeful', 'surprised', 'content',
    'disappointed', 'embarrassed', 'ashamed', 'jealous', 'bored',
    'wonderful', 'terrible', 'great', 'awful', 'amazing', 'horrible'
]);

const COMMON_NAMES_PATTERN = /(?:with|and|called|named|saw|met|told|asked|visited)\s+([A-Z][a-z]{2,})/g;
const PLACE_INDICATORS = new Set([
    'park', 'hospital', 'home', 'house', 'store', 'shop', 'market',
    'church', 'temple', 'mosque', 'school', 'office', 'garden',
    'kitchen', 'bedroom', 'bathroom', 'restaurant', 'cafe', 'mall',
    'library', 'bank', 'pharmacy', 'station', 'airport', 'beach'
]);

/**
 * Analyze transcript and produce CVI features + score.
 * @param {string} text - Raw transcript
 * @param {number} durationSeconds - Recording duration in seconds
 * @returns {{ features: object, cviScore: number, warnings: string[] }}
 */
function analyzeCVI(text, durationSeconds) {
    if (!text || typeof text !== 'string' || text.trim().length < 10) {
        return {
            features: getEmptyFeatures(),
            cviScore: 0,
            warnings: ['Insufficient speech detected']
        };
    }

    const lowerText = text.toLowerCase();
    const words = lowerText.split(/\s+/).filter(w => w.length > 0);
    const totalWords = words.length;
    const durationMinutes = Math.max(durationSeconds / 60, 0.1);

    // 1. Speech Rate (words per minute)
    const speechRate = Math.round(totalWords / durationMinutes);
    const speechRateScore = scoreSpeechRate(speechRate);

    // 2. Filler Words
    const fillerCount = countFillers(lowerText, words);
    const fillerRatio = totalWords > 0 ? fillerCount / totalWords : 0;
    const fillerScore = scoreFillerRatio(fillerRatio);

    // 3. Vocabulary Richness (unique words / total words)
    const uniqueWords = new Set(words.map(w => w.replace(/[^a-z']/g, '')).filter(w => w.length > 2));
    const vocabRichness = totalWords > 0 ? uniqueWords.size / totalWords : 0;
    const vocabScore = scoreVocabRichness(vocabRichness);

    // 4. Sentence Completeness
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 3);
    const totalSentences = Math.max(sentences.length, 1);
    const avgSentenceLen = totalWords / totalSentences;
    const sentenceScore = scoreSentenceQuality(sentences, avgSentenceLen);

    // 5. Event Sequencing (temporal markers)
    const temporalCount = countTemporalMarkers(words);
    const sequenceScore = scoreSequencing(temporalCount, totalSentences);

    // 6. Entity Mentions (people + places)
    const people = extractPeople(text);
    const places = countPlaces(words);
    const entityScore = scoreEntities(people.length, places);

    // 7. Repetition
    const repetitionRatio = computeRepetition(words);
    const repetitionScore = scoreRepetition(repetitionRatio);

    // 8. Emotional Vocabulary
    const emotionCount = countEmotionWords(words);
    const emotionScore = scoreEmotions(emotionCount);

    // Weighted CVI Score
    const cviScore = Math.round(
        speechRateScore * 0.15 +
        fillerScore * 0.15 +
        vocabScore * 0.15 +
        sentenceScore * 0.15 +
        sequenceScore * 0.15 +
        entityScore * 0.10 +
        repetitionScore * 0.10 +
        emotionScore * 0.05
    );

    const features = {
        speechRate,
        speechRateScore,
        fillerCount,
        fillerRatio: Math.round(fillerRatio * 100) / 100,
        fillerScore,
        uniqueWordCount: uniqueWords.size,
        vocabRichness: Math.round(vocabRichness * 100) / 100,
        vocabScore,
        sentenceCount: totalSentences,
        avgSentenceLength: Math.round(avgSentenceLen * 10) / 10,
        sentenceScore,
        temporalMarkers: temporalCount,
        sequenceScore,
        peopleCount: people.length,
        placeCount: places,
        entityScore,
        repetitionRatio: Math.round(repetitionRatio * 100) / 100,
        repetitionScore,
        emotionWordCount: emotionCount,
        emotionScore,
        totalWords,
        durationSeconds,
    };

    const warnings = generateWarnings(features);

    return { features, cviScore: Math.min(100, Math.max(0, cviScore)), warnings };
}

// ---- Scoring Functions ----

function scoreSpeechRate(wpm) {
    // Optimal: 120-150 WPM. Too slow or too fast is concerning.
    if (wpm >= 120 && wpm <= 150) return 100;
    if (wpm >= 100 && wpm < 120) return 80;
    if (wpm >= 80 && wpm < 100) return 60;
    if (wpm >= 150 && wpm <= 180) return 85;
    if (wpm >= 60 && wpm < 80) return 40;
    if (wpm > 180) return 60;
    return 20; // Very slow speech
}

function scoreFillerRatio(ratio) {
    if (ratio <= 0.02) return 100;
    if (ratio <= 0.05) return 85;
    if (ratio <= 0.08) return 70;
    if (ratio <= 0.12) return 50;
    if (ratio <= 0.18) return 30;
    return 15;
}

function scoreVocabRichness(ratio) {
    if (ratio >= 0.70) return 100;
    if (ratio >= 0.60) return 85;
    if (ratio >= 0.50) return 70;
    if (ratio >= 0.40) return 55;
    if (ratio >= 0.30) return 35;
    return 20;
}

function scoreSentenceQuality(sentences, avgLen) {
    let score = 50;
    // Reward reasonable sentence length (8-20 words)
    if (avgLen >= 8 && avgLen <= 20) score += 30;
    else if (avgLen >= 5) score += 15;
    // Reward multiple sentences
    if (sentences.length >= 5) score += 20;
    else if (sentences.length >= 3) score += 10;
    return Math.min(100, score);
}

function scoreSequencing(temporalCount, sentenceCount) {
    const ratio = temporalCount / Math.max(sentenceCount, 1);
    if (ratio >= 0.5) return 100;
    if (ratio >= 0.3) return 80;
    if (ratio >= 0.2) return 60;
    if (ratio >= 0.1) return 40;
    if (temporalCount >= 1) return 25;
    return 10;
}

function scoreEntities(peopleCount, placeCount) {
    const total = peopleCount + placeCount;
    if (total >= 4) return 100;
    if (total >= 3) return 85;
    if (total >= 2) return 65;
    if (total >= 1) return 45;
    return 15;
}

function scoreRepetition(ratio) {
    if (ratio <= 0.02) return 100;
    if (ratio <= 0.05) return 85;
    if (ratio <= 0.10) return 65;
    if (ratio <= 0.15) return 45;
    if (ratio <= 0.25) return 25;
    return 10;
}

function scoreEmotions(count) {
    if (count >= 4) return 100;
    if (count >= 3) return 85;
    if (count >= 2) return 65;
    if (count >= 1) return 45;
    return 20;
}

// ---- Extraction Helpers ----

function countFillers(lowerText, words) {
    let count = 0;
    // Single-word fillers
    for (const w of words) {
        const clean = w.replace(/[^a-z]/g, '');
        if (FILLER_WORDS.has(clean)) count++;
    }
    // Multi-word fillers
    for (const filler of FILLER_WORDS) {
        if (filler.includes(' ') && lowerText.includes(filler)) {
            count += (lowerText.split(filler).length - 1);
        }
    }
    return count;
}

function countTemporalMarkers(words) {
    let count = 0;
    for (const w of words) {
        if (TEMPORAL_MARKERS.has(w.replace(/[^a-z]/g, ''))) count++;
    }
    return count;
}

function extractPeople(text) {
    const people = new Set();
    let match;
    const regex = new RegExp(COMMON_NAMES_PATTERN.source, 'g');
    while ((match = regex.exec(text)) !== null) {
        people.add(match[1]);
    }
    // Also find mid-sentence capitalized words
    const sentences = text.split(/[.!?]+/);
    for (const s of sentences) {
        const sWords = s.trim().split(/\s+/);
        for (let i = 1; i < sWords.length; i++) {
            const w = sWords[i].replace(/[^a-zA-Z']/g, '');
            if (w.length >= 3 && w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase()) {
                people.add(w);
            }
        }
    }
    return [...people];
}

function countPlaces(words) {
    let count = 0;
    for (const w of words) {
        if (PLACE_INDICATORS.has(w.replace(/[^a-z]/g, ''))) count++;
    }
    return Math.min(count, 5); // Cap
}

function computeRepetition(words) {
    if (words.length < 4) return 0;
    let repeats = 0;
    for (let i = 1; i < words.length; i++) {
        if (words[i] === words[i - 1] && words[i].length > 2) repeats++;
    }
    // Check 2-word phrase repetition
    for (let i = 2; i < words.length; i++) {
        const bigram = words[i - 1] + ' ' + words[i];
        for (let j = i + 2; j < words.length; j++) {
            if (words[j - 1] + ' ' + words[j] === bigram) {
                repeats++;
                break;
            }
        }
    }
    return repeats / words.length;
}

function countEmotionWords(words) {
    let count = 0;
    for (const w of words) {
        if (EMOTION_WORDS.has(w.replace(/[^a-z]/g, ''))) count++;
    }
    return count;
}

// ---- Warnings ----

function generateWarnings(features) {
    const warnings = [];
    if (features.speechRate < 80) warnings.push('Speech rate is slower than normal');
    if (features.fillerRatio > 0.10) warnings.push('High frequency of filler words/hesitations');
    if (features.vocabRichness < 0.40) warnings.push('Reduced vocabulary diversity');
    if (features.sentenceScore < 50) warnings.push('Reduced sentence complexity');
    if (features.sequenceScore < 40) warnings.push('Difficulty sequencing events');
    if (features.entityScore < 40) warnings.push('Lower recall of people and places');
    if (features.repetitionRatio > 0.10) warnings.push('Increased repetition patterns');
    if (features.emotionWordCount === 0) warnings.push('No emotional vocabulary detected');
    return warnings;
}

function getEmptyFeatures() {
    return {
        speechRate: 0, speechRateScore: 0,
        fillerCount: 0, fillerRatio: 0, fillerScore: 0,
        uniqueWordCount: 0, vocabRichness: 0, vocabScore: 0,
        sentenceCount: 0, avgSentenceLength: 0, sentenceScore: 0,
        temporalMarkers: 0, sequenceScore: 0,
        peopleCount: 0, placeCount: 0, entityScore: 0,
        repetitionRatio: 0, repetitionScore: 0,
        emotionWordCount: 0, emotionScore: 0,
        totalWords: 0, durationSeconds: 0,
    };
}

// ---- Daily Prompts ----

const DAILY_PROMPTS = [
    "Please describe what you did today from morning till now.",
    "Did you meet anyone today? Tell me about it.",
    "What made you feel happy or upset today?",
    "Tell me about the meals you had today and who you ate with.",
    "What did you see or hear today that caught your attention?",
    "Describe a conversation you had today — who was it with and what was it about?",
    "What are you looking forward to tomorrow?",
    "Tell me about something you remembered today from the past.",
    "Describe the weather today and what you did because of it.",
    "Who helped you today and what did they do?",
];

function getDailyPrompt() {
    // Use date-based index so it's consistent within the same day
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    return DAILY_PROMPTS[dayOfYear % DAILY_PROMPTS.length];
}

module.exports = { analyzeCVI, getDailyPrompt };
