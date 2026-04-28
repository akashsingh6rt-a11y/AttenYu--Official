/**
 * add_extra_class.js
 * Adds Tuesday P8 (15:40-16:00) — Extra Class — after SE
 */
require('dotenv').config();
const pool = require('./src/config/db');

const DEPT    = 'Computer Science & Cyber Security';
const SECTION = 'D';

async function run() {
  const client = await pool.connect();
  try {
    // Check if slot already exists
    const exists = await client.query(`
      SELECT id FROM timetable
      WHERE day = 'Tuesday' AND time_slot = '15:40-16:00' AND section = $1 AND department = $2
    `, [SECTION, DEPT]);

    if (exists.rows.length > 0) {
      console.log('ℹ️  Slot already exists, skipping.');
      return;
    }

    // Use Jesu Rathinam (SE teacher) as the faculty for the extra class
    const res = await client.query(`
      INSERT INTO timetable (subject, faculty_id, classroom, day, time_slot, section, department)
      VALUES (
        'Extra Class',
        (SELECT id FROM faculty WHERE user_id = (SELECT id FROM users WHERE email = 'jesu.rathinam@attenyu.edu')),
        'BMS 952', 'Tuesday', '15:40-16:00', $1, $2
      )
      RETURNING id, day, time_slot, subject
    `, [SECTION, DEPT]);

    console.log('✅ Added:', JSON.stringify(res.rows[0]));

    // Show full Tuesday
    const tue = await client.query(`
      SELECT time_slot, subject FROM timetable
      WHERE day = 'Tuesday' AND section = $1 AND department = $2
      ORDER BY time_slot
    `, [SECTION, DEPT]);

    console.log('\n📅 Tuesday CS-D (final):');
    for (const r of tue.rows) {
      console.log(`  ${r.time_slot}  ${r.subject}`);
    }
  } catch (err) {
    console.error('❌ Failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(() => process.exit(1));
