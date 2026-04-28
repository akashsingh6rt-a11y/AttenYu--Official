/**
 * migrate_timetable_fix.js
 * Fixes Tuesday SE placement:
 *   - Revert P2/P3/P4 back to CNS / DAA / AI
 *   - Add SE at P7 (14:50-15:40) — new slot
 */
require('dotenv').config();
const pool = require('./src/config/db');

const DEPT    = 'Computer Science & Cyber Security';
const SECTION = 'D';
const CLASSROOM = 'BMS 952';

async function fix() {
  const client = await pool.connect();
  try {
    console.log('🔄 Fixing Tuesday timetable...\n');

    // ── Revert P2 → CNS (Shanthi, faculty_id 5) ──
    await client.query(`
      UPDATE timetable
      SET subject    = 'Cryptography & Network Security (21CSE281T)',
          faculty_id = (SELECT id FROM faculty WHERE user_id = (SELECT id FROM users WHERE email = 'shanthi.vasu@attenyu.edu')),
          classroom  = $1
      WHERE day = 'Tuesday' AND time_slot = '08:50-09:40' AND section = $2 AND department = $3
    `, [CLASSROOM, SECTION, DEPT]);
    console.log('✅ Tue P2 (08:50-09:40) → CNS (Shanthi)');

    // ── Revert P3 → DAA (Ancy Breen, faculty_id 2) ──
    await client.query(`
      UPDATE timetable
      SET subject    = 'Design & Analysis of Algorithms (21CSC204J)',
          faculty_id = (SELECT id FROM faculty WHERE user_id = (SELECT id FROM users WHERE email = 'ancy.breen@attenyu.edu')),
          classroom  = $1
      WHERE day = 'Tuesday' AND time_slot = '09:50-10:40' AND section = $2 AND department = $3
    `, [CLASSROOM, SECTION, DEPT]);
    console.log('✅ Tue P3 (09:50-10:40) → DAA (Ancy Breen)');

    // ── Revert P4 → AI (Lakshmi, faculty_id 4) ──
    await client.query(`
      UPDATE timetable
      SET subject    = 'Artificial Intelligence (21CSC206T)',
          faculty_id = (SELECT id FROM faculty WHERE user_id = (SELECT id FROM users WHERE email = 's.lakshmi@attenyu.edu')),
          classroom  = $1
      WHERE day = 'Tuesday' AND time_slot = '10:40-11:30' AND section = $2 AND department = $3
    `, [CLASSROOM, SECTION, DEPT]);
    console.log('✅ Tue P4 (10:40-11:30) → AI (Lakshmi)');

    // ── Add P7 (14:50-15:40) → SE (Jesu) — only if not already there ──
    const existing = await client.query(`
      SELECT id FROM timetable
      WHERE day = 'Tuesday' AND time_slot = '14:50-15:40' AND section = $1 AND department = $2
    `, [SECTION, DEPT]);

    if (existing.rows.length === 0) {
      await client.query(`
        INSERT INTO timetable (subject, faculty_id, classroom, day, time_slot, section, department)
        VALUES (
          'Social Engineering (21PDH201T)',
          (SELECT id FROM faculty WHERE user_id = (SELECT id FROM users WHERE email = 'jesu.rathinam@attenyu.edu')),
          $1, 'Tuesday', '14:50-15:40', $2, $3
        )
      `, [CLASSROOM, SECTION, DEPT]);
      console.log('✅ Tue P7 (14:50-15:40) → SE (Jesu) [NEW SLOT ADDED]');
    } else {
      console.log('ℹ️  Tue P7 already exists, skipping insert');
    }

    // ── Print final Tuesday timetable ──
    const tue = await client.query(`
      SELECT time_slot, subject, classroom
      FROM timetable
      WHERE day = 'Tuesday' AND section = $1 AND department = $2
      ORDER BY time_slot
    `, [SECTION, DEPT]);

    console.log('\n📅 Tuesday CS-D after fix:');
    console.log('────────────────────────────────────────────────────────────');
    for (const r of tue.rows) {
      console.log(`  ${r.time_slot}  ${r.subject.substring(0, 42).padEnd(42)}  📍 ${r.classroom}`);
    }
    console.log('────────────────────────────────────────────────────────────\n');
    console.log('🎉 Fix complete!');

  } catch (err) {
    console.error('❌ Fix failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

fix().catch(() => process.exit(1));
