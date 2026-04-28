/**
 * migrate_timetable.js
 * Updates the live timetable:
 *   - Wednesday periods 2-4 → all DTM (Loganathan, B-III 101)
 *   - Tuesday periods 2-4   → all SE  (Jesu Rathinam, BMS 952)
 */
require('dotenv').config();
const pool = require('./src/config/db');

const DEPT    = 'Computer Science & Cyber Security';
const SECTION = 'D';

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('🔄 Applying timetable changes...\n');

    // ── Wednesday: periods 2, 3, 4 → all DTM ──────────────────────────────
    // Period 2 (08:50-09:40) already DTM — no change needed
    // Period 3 (09:50-10:40) was DAA → DTM
    // Period 4 (10:40-11:30) already DTM — no change needed

    const wed3 = await client.query(`
      UPDATE timetable
      SET subject    = 'Design Thinking Methodology (21DCS201P)',
          faculty_id = (SELECT id FROM faculty WHERE user_id = (SELECT id FROM users WHERE email = 'p.loganathan@attenyu.edu')),
          classroom  = 'B-III 101'
      WHERE day = 'Wednesday' AND time_slot = '09:50-10:40'
        AND section = $1 AND department = $2
      RETURNING id, day, time_slot, subject
    `, [SECTION, DEPT]);
    console.log(`✅ Wed P3 updated: ${JSON.stringify(wed3.rows[0])}`);

    // ── Tuesday: periods 2, 3, 4 → all SE ────────────────────────────────
    // Period 2 (08:50-09:40) was CNS → SE
    // Period 3 (09:50-10:40) was DAA → SE
    // Period 4 (10:40-11:30) was AI  → SE

    const seSlots = ['08:50-09:40', '09:50-10:40', '10:40-11:30'];
    for (const slot of seSlots) {
      const res = await client.query(`
        UPDATE timetable
        SET subject    = 'Social Engineering (21PDH201T)',
            faculty_id = (SELECT id FROM faculty WHERE user_id = (SELECT id FROM users WHERE email = 'jesu.rathinam@attenyu.edu')),
            classroom  = 'BMS 952'
        WHERE day = 'Tuesday' AND time_slot = $1
          AND section = $2 AND department = $3
        RETURNING id, day, time_slot, subject
      `, [slot, SECTION, DEPT]);
      console.log(`✅ Tue ${slot} updated: ${JSON.stringify(res.rows[0])}`);
    }

    console.log('\n🎉 Timetable migration complete!');
    console.log('\nNew layout:');
    console.log('  TUESDAY  : P2 (08:50) SE | P3 (09:50) SE | P4 (10:40) SE | P5 (13:10) DAA Lab | P6 (14:00) SE');
    console.log('  WEDNESDAY: P2 (08:50) DTM | P3 (09:50) DTM | P4 (10:40) DTM');

    // Show full updated timetable
    const all = await client.query(`
      SELECT day, time_slot, subject, classroom
      FROM timetable
      WHERE section = $1 AND department = $2
      ORDER BY
        CASE day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3 WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 END,
        time_slot
    `, [SECTION, DEPT]);

    console.log('\n📅 Full CS-D Timetable after migration:');
    console.log('─────────────────────────────────────────────────────────────────');
    for (const row of all.rows) {
      console.log(`  ${row.day.padEnd(10)} ${row.time_slot}  ${row.subject.substring(0, 45).padEnd(45)}  📍 ${row.classroom}`);
    }
    console.log('─────────────────────────────────────────────────────────────────');

  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch(() => process.exit(1));
