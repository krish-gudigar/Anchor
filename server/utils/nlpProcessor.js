// ==================== LIGHTWEIGHT NLP PROCESSOR ====================
// Keyword-based entity extraction — no ML dependencies needed.

// ---- Emotion keywords ----
const EMOTION_MAP = {
    happy:     ['happy', 'glad', 'joyful', 'excited', 'wonderful', 'great', 'amazing', 'fantastic', 'delighted', 'cheerful', 'blessed', 'grateful', 'thankful', 'loved', 'beautiful', 'lovely', 'fun', 'enjoying', 'enjoyed', 'laugh', 'laughed', 'smile', 'smiled'],
    sad:       ['sad', 'unhappy', 'crying', 'cried', 'upset', 'depressed', 'lonely', 'alone', 'miss', 'missed', 'missing', 'heartbroken', 'grief', 'grieve', 'mourn', 'mourning', 'lost', 'sorrow', 'tearful'],
    anxious:   ['anxious', 'worried', 'nervous', 'scared', 'afraid', 'fearful', 'panic', 'panicked', 'stress', 'stressed', 'tense', 'uneasy', 'restless', 'overwhelmed', 'dread'],
    confused:  ['confused', 'confusing', 'forgot', 'forget', 'forgetful', 'lost', 'disoriented', 'unsure', 'uncertain', 'puzzled', 'bewildered', 'mixed up', 'muddled', 'blank'],
    angry:     ['angry', 'mad', 'furious', 'annoyed', 'irritated', 'frustrated', 'upset', 'rage', 'yelled', 'shouted', 'argued', 'argument'],
    calm:      ['calm', 'peaceful', 'relaxed', 'serene', 'quiet', 'content', 'comfortable', 'cozy', 'rested', 'meditated', 'gentle', 'soothing'],
    tired:     ['tired', 'exhausted', 'sleepy', 'fatigued', 'drowsy', 'weak', 'drained', 'worn out'],
    nostalgic: ['remember', 'remembered', 'reminds', 'reminded', 'nostalgia', 'nostalgic', 'memories', 'old days', 'back then', 'used to', 'childhood', 'younger', 'years ago'],
};

// ---- Activity keywords ----
const ACTIVITY_MAP = {
    walking:    ['walked', 'walking', 'walk', 'stroll', 'strolled', 'hike', 'hiked'],
    eating:     ['ate', 'eating', 'eat', 'breakfast', 'lunch', 'dinner', 'snack', 'meal', 'cooked', 'cooking', 'cook', 'baked', 'baking'],
    visiting:   ['visited', 'visiting', 'visit', 'went to', 'came over', 'stopped by', 'dropped by'],
    exercising: ['exercise', 'exercised', 'yoga', 'stretching', 'workout', 'jogging', 'running', 'gym'],
    reading:    ['read', 'reading', 'book', 'newspaper', 'magazine', 'story', 'stories'],
    watching:   ['watched', 'watching', 'watch', 'movie', 'film', 'show', 'television', 'tv', 'video'],
    playing:    ['played', 'playing', 'play', 'game', 'cards', 'chess', 'puzzle', 'puzzles'],
    talking:    ['talked', 'talking', 'talk', 'chat', 'chatted', 'chatting', 'called', 'calling', 'phone', 'conversation'],
    praying:    ['prayed', 'praying', 'pray', 'prayer', 'temple', 'church', 'mosque', 'worship', 'devotion'],
    shopping:   ['shop', 'shopped', 'shopping', 'bought', 'buying', 'market', 'store', 'mall'],
    gardening:  ['garden', 'gardening', 'planted', 'planting', 'flowers', 'plants', 'watering'],
    sleeping:   ['slept', 'sleeping', 'sleep', 'nap', 'napped', 'rest', 'rested', 'resting'],
    traveling:  ['travel', 'traveled', 'travelling', 'trip', 'journey', 'drove', 'driving', 'flight', 'train'],
    celebrating:['celebrate', 'celebrated', 'celebration', 'birthday', 'anniversary', 'party', 'festival', 'wedding'],
    cleaning:   ['cleaned', 'cleaning', 'clean', 'washing', 'laundry', 'tidying', 'sweeping'],
    singing:    ['sang', 'singing', 'sing', 'song', 'songs', 'music', 'humming', 'listening to music'],
};

// ---- Relation keywords for auto-detection ----
const RELATION_KEYWORDS = [
    'mother', 'mom', 'mum', 'mama', 'mommy',
    'father', 'dad', 'papa', 'daddy',
    'brother', 'bro',
    'sister', 'sis',
    'son',
    'daughter',
    'wife',
    'husband',
    'grandmother', 'grandma', 'nana', 'granny',
    'grandfather', 'grandpa', 'grandad',
    'uncle',
    'aunt', 'auntie',
    'cousin',
    'nephew',
    'niece',
    'friend',
    'neighbor', 'neighbour',
    'doctor', 'nurse',
    'caregiver', 'caretaker',
    'colleague', 'coworker',
    'teacher',
    'helper',
];

// Normalize relation to a canonical form
function normalizeRelation(rel) {
    const r = rel.toLowerCase();
    if (['mom', 'mum', 'mama', 'mommy'].includes(r)) return 'Mother';
    if (['dad', 'papa', 'daddy'].includes(r)) return 'Father';
    if (r === 'bro') return 'Brother';
    if (r === 'sis') return 'Sister';
    if (['grandma', 'nana', 'granny'].includes(r)) return 'Grandmother';
    if (['grandpa', 'grandad'].includes(r)) return 'Grandfather';
    if (['auntie'].includes(r)) return 'Aunt';
    if (['neighbour'].includes(r)) return 'Neighbor';
    if (['caretaker'].includes(r)) return 'Caregiver';
    if (['coworker'].includes(r)) return 'Colleague';
    return r.charAt(0).toUpperCase() + r.slice(1);
}

// ---- Common non-name words that start with capital letters ----
const STOP_WORDS = new Set([
    'I', 'The', 'A', 'An', 'My', 'We', 'He', 'She', 'It', 'They', 'This', 'That',
    'Today', 'Yesterday', 'Tomorrow', 'Monday', 'Tuesday', 'Wednesday', 'Thursday',
    'Friday', 'Saturday', 'Sunday', 'January', 'February', 'March', 'April', 'May',
    'June', 'July', 'August', 'September', 'October', 'November', 'December',
    'Morning', 'Afternoon', 'Evening', 'Night', 'Then', 'After', 'Before',
    'Also', 'But', 'And', 'Or', 'So', 'Very', 'Really', 'Just', 'Had', 'Has',
    'Was', 'Were', 'Did', 'Do', 'Got', 'Get', 'Good', 'Bad', 'OK', 'Well',
    'Home', 'House', 'Hospital', 'Doctor', 'Park', 'Church', 'Temple', 'School',
    'With', 'For', 'From', 'About',
]);

/**
 * Extract people, emotions, activities, and people with relations from raw text.
 * @param {string} text - The raw transcribed text.
 * @returns {{ people: string[], emotions: string[], activity: string, peopleWithRelations: Array<{name: string, relation: string}> }}
 */
function processText(text) {
    if (!text || typeof text !== 'string') {
        return { people: [], emotions: [], activity: '', peopleWithRelations: [] };
    }

    const lowerText = text.toLowerCase();
    const words = lowerText.split(/\s+/);

    // ---- Extract emotions ----
    const detectedEmotions = new Set();
    for (const [emotion, keywords] of Object.entries(EMOTION_MAP)) {
        for (const keyword of keywords) {
            if (keyword.includes(' ')) {
                if (lowerText.includes(keyword)) detectedEmotions.add(emotion);
            } else {
                if (words.includes(keyword)) detectedEmotions.add(emotion);
            }
        }
    }

    // ---- Extract activities ----
    let bestActivity = '';
    let bestActivityScore = 0;
    for (const [activity, keywords] of Object.entries(ACTIVITY_MAP)) {
        let score = 0;
        for (const keyword of keywords) {
            if (keyword.includes(' ')) {
                if (lowerText.includes(keyword)) score += 2;
            } else {
                if (words.includes(keyword)) score++;
            }
        }
        if (score > bestActivityScore) {
            bestActivityScore = score;
            bestActivity = activity;
        }
    }

    // ---- Extract people (capitalized words that aren't stop words) ----
    const people = new Set();
    const sentences = text.split(/[.!?]+/);
    for (const sentence of sentences) {
        const trimmed = sentence.trim();
        if (!trimmed) continue;
        
        const sentenceWords = trimmed.split(/\s+/);
        for (let i = 0; i < sentenceWords.length; i++) {
            const word = sentenceWords[i].replace(/[^a-zA-Z']/g, '');
            if (!word || word.length < 2) continue;

            if (word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase()) {
                if (i === 0) continue;
                if (STOP_WORDS.has(word)) continue;
                if (word === word.toUpperCase() && word.length <= 3) continue;
                people.add(word);
            }
        }
    }

    // Also detect "with [Name]", "and [Name]" patterns
    const namePatterns = /(?:with|and|called|named|saw|met|told|asked|visited)\s+([A-Z][a-z]{2,})/g;
    let match;
    while ((match = namePatterns.exec(text)) !== null) {
        const name = match[1];
        if (!STOP_WORDS.has(name)) {
            people.add(name);
        }
    }

    // ---- Extract people with relations ----
    const peopleWithRelations = extractPeopleWithRelations(text);

    return {
        people: [...people],
        emotions: [...detectedEmotions],
        activity: bestActivity,
        peopleWithRelations,
    };
}

/**
 * Extract name+relation pairs from text.
 * Uses CASE-SENSITIVE regex ('g' not 'gi') so [A-Z] properly requires uppercase names.
 * Patterns:
 *   "my sister Sarah" / "my friend John"
 *   "Sarah is my friend" / "John who is my brother"
 *   "Sarah, my sister"
 */
function extractPeopleWithRelations(text) {
    const found = new Map();
    const relJoined = RELATION_KEYWORDS.join('|');

    function isValidName(n) {
        return n && n.length >= 3 && /^[A-Z]/.test(n) && !STOP_WORDS.has(n);
    }

    // Pattern 1: "my [relation] [Name]" — e.g. "my sister Sarah"
    const p1 = new RegExp('[Mm]y\\s+(' + relJoined + ')\\s+(?:called\\s+|named\\s+)?([A-Z][a-z]{2,})', 'g');
    let m;
    while ((m = p1.exec(text)) !== null) {
        if (isValidName(m[2])) found.set(m[2], normalizeRelation(m[1]));
    }

    // Pattern 2: "[Name] is/was my [relation]" — e.g. "Sarah is my friend"
    const p2 = new RegExp('([A-Z][a-z]{2,})\\s+(?:who\\s+)?(?:is|was)\\s+[Mm]y\\s+(' + relJoined + ')', 'g');
    while ((m = p2.exec(text)) !== null) {
        if (isValidName(m[1])) found.set(m[1], normalizeRelation(m[2]));
    }

    // Pattern 3: "[Name], my [relation]" — e.g. "Sarah, my sister"
    const p3 = new RegExp('([A-Z][a-z]{2,}),?\\s+[Mm]y\\s+(' + relJoined + ')', 'g');
    while ((m = p3.exec(text)) !== null) {
        if (isValidName(m[1])) found.set(m[1], normalizeRelation(m[2]));
    }

    return [...found.entries()].map(([name, relation]) => ({ name, relation }));
}

module.exports = { processText };
