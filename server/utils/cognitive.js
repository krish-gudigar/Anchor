// ==================== COGNITIVE CALCULATION HELPERS ====================

const ALL_EXERCISE_TYPES = [
    'word-recall', 'story-recall', 'name-face',
    'pattern-recall', 'sequence-sort', 'speed-match',
];

/**
 * Adaptive difficulty calculation based on recent session scores and response times.
 * Difficulty range: 1 (Easy) → 4 (Expert)
 */
function calculateDifficulty(sessions, currentDifficulty) {
    if (sessions.length < 2) return currentDifficulty || 1;

    const recent = sessions.slice(-3);
    const avgScore = recent.reduce((sum, s) => sum + (s.score / s.total), 0) / recent.length;

    let diff = currentDifficulty || 1;
    if (avgScore >= 0.8 && recent.length >= 2) diff = Math.min(diff + 1, 4);
    else if (avgScore <= 0.4 && recent.length >= 2) diff = Math.max(diff - 1, 1);

    // If response time is too high, ease off
    const avgTime = recent.reduce((sum, s) => sum + (s.responseTimeMs || 0), 0) / recent.length;
    if (avgTime > 45000 && diff > 1) diff = Math.max(diff - 1, 1);

    return diff;
}

/**
 * Calculate performance trend from session history.
 * Returns: 'improving' | 'declining' | 'stable'
 */
function calculateTrend(sessions) {
    if (sessions.length < 5) return 'stable';

    const recent = sessions.slice(-4);
    const older = sessions.slice(-8, -4);
    if (older.length < 2) return 'stable';

    const recentAvg = recent.reduce((s, r) => s + (r.score / r.total), 0) / recent.length;
    const olderAvg = older.reduce((s, r) => s + (r.score / r.total), 0) / older.length;

    if (recentAvg > olderAvg + 0.15) return 'improving';
    if (recentAvg < olderAvg - 0.15) return 'declining';
    return 'stable';
}

/**
 * Generate personalized daily challenges based on the patient's cognitive performance.
 * Prioritizes weaker/declining exercise areas.
 */
function generateDailyChallenges(perfRows) {
    const perfMap = {};
    perfRows.forEach(p => {
        const sessions = JSON.parse(p.sessions_json || '[]');
        const avgScore = sessions.length
            ? Math.round(sessions.reduce((s, r) => s + (r.score / r.total), 0) / sessions.length * 100)
            : 50;
        perfMap[p.exercise_type] = {
            avgScore,
            trend: p.trend,
            difficulty: p.current_difficulty,
            sessions: sessions.length,
        };
    });

    // Score each exercise type: lower score = higher priority (weaker areas)
    const scored = ALL_EXERCISE_TYPES.map(type => {
        const perf = perfMap[type];
        if (!perf) return { type, priority: 80, difficulty: 'easy' };
        let priority = 100 - perf.avgScore;
        if (perf.trend === 'declining') priority += 20;
        if (perf.trend === 'improving') priority -= 10;
        const diffLabels = ['easy', 'medium', 'hard', 'expert'];
        return { type, priority, difficulty: diffLabels[(perf.difficulty || 1) - 1] };
    });

    scored.sort((a, b) => b.priority - a.priority);
    const picked = scored.slice(0, 3);

    return picked.map((c, i) => ({
        id: i,
        exerciseType: c.type,
        difficulty: c.difficulty,
        completed: false,
        score: null,
    }));
}

module.exports = {
    ALL_EXERCISE_TYPES,
    calculateDifficulty,
    calculateTrend,
    generateDailyChallenges,
};
