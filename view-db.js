const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

(async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database(fs.readFileSync(path.join(__dirname, 'anchor.db')));

    function show(title, sql) {
        console.log(`\n${'='.repeat(50)}`);
        console.log(`  ${title}`);
        console.log('='.repeat(50));
        try {
            const result = db.exec(sql);
            if (result[0]) {
                console.log('  ' + result[0].columns.join(' | '));
                console.log('  ' + '-'.repeat(60));
                result[0].values.forEach(row => {
                    console.log('  ' + row.map(v => v === null ? '(null)' : String(v).substring(0, 50)).join(' | '));
                });
                console.log(`  Total: ${result[0].values.length} rows`);
            } else {
                console.log('  (empty)');
            }
        } catch(e) {
            console.log('  Table not found or error:', e.message);
        }
    }

    show('USERS', 'SELECT id, name, email, role, linked_patient_id FROM users');
    show('RELATIVES', 'SELECT id, patient_id, name, relation, age, phone FROM relatives');
    show('MEMORIES', 'SELECT id, relative_id, text FROM memories');
    show('TASKS', 'SELECT id, title, date, time, status, notified FROM tasks');
    show('REPORTS', 'SELECT id, category, notes, date, file_path FROM reports');
    show('SOS ALERTS', 'SELECT id, patient_id, timestamp, seen FROM sos_alerts');
    show('COGNITIVE PERFORMANCE', 'SELECT * FROM cognitive_perf');
    show('DAILY CHALLENGES', 'SELECT patient_id, date, completed, streak FROM daily_challenges');

    db.close();
})();
