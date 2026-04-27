const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

(async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database(fs.readFileSync(path.join(__dirname, 'anchor.db')));

    // Get all table names
    const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
    if (!tables[0]) { console.log('No tables found'); return; }

    const outDir = path.join(__dirname, 'db-export');
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

    for (const [tableName] of tables[0].values) {
        const result = db.exec(`SELECT * FROM "${tableName}"`);
        if (!result[0]) {
            console.log(`  ${tableName}: (empty)`);
            continue;
        }

        const headers = result[0].columns.join(',');
        const rows = result[0].values.map(row =>
            row.map(v => {
                if (v === null) return '';
                const s = String(v);
                // Escape commas and quotes for CSV
                if (s.includes(',') || s.includes('"') || s.includes('\n')) {
                    return '"' + s.replace(/"/g, '""') + '"';
                }
                return s;
            }).join(',')
        );

        const csv = headers + '\n' + rows.join('\n');
        const filePath = path.join(outDir, `${tableName}.csv`);
        fs.writeFileSync(filePath, csv);
        console.log(`  ✅ ${tableName}.csv (${result[0].values.length} rows)`);
    }

    db.close();
    console.log(`\nAll files saved to: ${outDir}`);
    console.log('Open them in Excel or any spreadsheet app!');
})();
