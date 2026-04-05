/**
 * classScheduler.js
 * Runs a cron job every minute (IST) to:
 *   1. Auto-start sessions when a timetable period begins
 *   2. Auto-close in-app auth windows that have expired (10-min window)
 *
 * IST = UTC+5:30, handled by setting the cron timezone.
 */
const cron = require('node-cron');
const pool = require('../config/db');

// Map timetable time_slot start times → period label
const PERIOD_TIMES = {
  '08:00': 1,
  '08:50': 2,
  '09:50': 3,
  '10:40': 4,
  '13:10': 5,
  '14:00': 6,
  '14:50': 7,
};

/**
 * Gets current IST time as HH:MM and day name.
 */
function getISTNow() {
  const now = new Date();
  // IST = UTC + 5h30m
  const istOffset = 5 * 60 + 30; // minutes
  const utcMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  const istMin = (utcMin + istOffset) % (24 * 60);
  const hh = String(Math.floor(istMin / 60)).padStart(2, '0');
  const mm = String(istMin % 60).padStart(2, '0');

  // IST day
  const istMs = now.getTime() + istOffset * 60 * 1000;
  const istDate = new Date(istMs);
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const dayName = days[istDate.getUTCDay()];

  return { time: `${hh}:${mm}`, dayName, istDate };
}

/**
 * Auto-start sessions for timetable entries whose time slot just began.
 */
async function autoStartSessions(io) {
  const { time, dayName } = getISTNow();

  // Check if current minute matches any timetable start
  const matchedPeriod = PERIOD_TIMES[time];
  if (!matchedPeriod) return; // not a class start minute

  console.log(`⏰ [ClassScheduler] ${dayName} ${time} — checking timetable for auto-start...`);

  try {
    // Find all timetable entries for this day + time slot start
    const ttRes = await pool.query(`
      SELECT t.*, f.id as fac_id, u.name as faculty_name
      FROM timetable t
      JOIN faculty f ON f.id = t.faculty_id
      JOIN users u ON u.id = f.user_id
      WHERE t.day = $1
        AND t.time_slot LIKE $2
    `, [dayName, `${time}%`]);

    for (const tt of ttRes.rows) {
      // Check if a non-closed session already exists for this faculty today
      const existing = await pool.query(`
        SELECT id FROM sessions
        WHERE faculty_id = $1
          AND status != 'closed'
          AND start_time >= CURRENT_DATE
      `, [tt.fac_id]);

      if (existing.rows.length > 0) {
        console.log(`ℹ️  [ClassScheduler] Session already active for faculty ${tt.faculty_name}, skipping.`);
        continue;
      }

      // Create session
      const sessRes = await pool.query(`
        INSERT INTO sessions (faculty_id, timetable_id, subject, classroom, section, department, status)
        VALUES ($1, $2, $3, $4, $5, $6, 'active')
        RETURNING *
      `, [tt.fac_id, tt.id, tt.subject, tt.classroom, tt.section, tt.department]);

      const session = sessRes.rows[0];

      // Pre-populate attendance
      await pool.query(`
        INSERT INTO attendance (student_id, session_id, status)
        SELECT s.id, $1, 'absent'
        FROM students s
        WHERE s.section = $2 AND s.department = $3
        ON CONFLICT DO NOTHING
      `, [session.id, tt.section, tt.department]);

      // Emit socket event to students
      const room = `section_${tt.section}_${tt.department}`;
      if (io) {
        io.to(room).emit('session:auto_started', {
          session_id: session.id,
          subject: tt.subject,
          faculty_name: tt.faculty_name,
          classroom: tt.classroom,
          time_slot: tt.time_slot,
        });
      }

      console.log(`🚀 [ClassScheduler] Auto-started session ${session.id}: "${tt.subject}" for ${tt.section}/${tt.department}`);
    }
  } catch (err) {
    console.error('❌ [ClassScheduler] autoStartSessions error:', err.message);
  }
}

/**
 * Close expired in-app auth windows and mark absent for non-responders.
 */
async function closeExpiredWindows(io) {
  try {
    const expiredRes = await pool.query(`
      SELECT id, section, department, subject
      FROM sessions
      WHERE status = 'attendance_open'
        AND attendance_window_end < NOW()
    `);

    for (const session of expiredRes.rows) {
      // Set back to active (class ongoing, window just closed)
      await pool.query(`
        UPDATE sessions SET status = 'active' WHERE id = $1
      `, [session.id]);

      const room = `section_${session.section}_${session.department}`;
      if (io) {
        io.to(room).emit('inapp:auth_closed', {
          session_id: session.id,
          subject: session.subject,
        });
        io.to(`session_${session.id}`).emit('inapp:auth_closed', {
          session_id: session.id,
        });
      }

      console.log(`⏱️  [ClassScheduler] In-app auth window closed for session ${session.id}: "${session.subject}"`);
    }
  } catch (err) {
    console.error('❌ [ClassScheduler] closeExpiredWindows error:', err.message);
  }
}

/**
 * Start the class scheduler.
 * Call once from server.js after socket is ready.
 */
function startClassScheduler(io) {
  // Run every minute, timezone IST
  cron.schedule('* * * * *', async () => {
    await autoStartSessions(io);
    await closeExpiredWindows(io);
  }, {
    timezone: 'Asia/Kolkata',
  });

  console.log('📅 [ClassScheduler] Started — auto-starting classes per SRM timetable (IST)');
}

module.exports = { startClassScheduler };
