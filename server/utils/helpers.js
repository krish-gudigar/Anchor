// ==================== UTILITY HELPERS ====================

/**
 * Generate a unique ID with a prefix (e.g. ANC-X3K7D2)
 */
function genId(prefix = 'ANC') {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id = '';
    for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return `${prefix}-${id}`;
}

/**
 * Strip sensitive fields from a user row for public API responses
 */
function userToPublic(row) {
    if (!row) return null;
    return {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        place: row.place,
        relation: row.relation,
        phone: row.phone,
        age: row.age,
        photoUrl: row.photo_url,
        linkedPatientId: row.linked_patient_id,
        createdAt: row.created_at,
    };
}

/**
 * Escape HTML special characters to prevent XSS
 */
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

module.exports = { genId, userToPublic, escapeHtml };
