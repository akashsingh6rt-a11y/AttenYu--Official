/**
 * classScheduler.js
 * Runs a cron job every minute (IST) to:
 *   1. Auto-start sessions when a timetable period begins
 *   2. Auto-close sessions after their 50-minute period ends
 *   3. Auto-close in-app auth windows that have expired (10-min window)
 *
 * Session lifecycle (weekly, auto-reset):
 *   - A session is only started once per timetable slot per week (keyed by date).
 *   - Sessions automatically close 50 minutes after their start time.
 *   - The next week, the slot is fresh again — no manual reset needed.
 *
 * IST = UTC+5:30, handled by setting the cron timezone.
 */
const cron = require('node-cron');
const pool = require('../config/db');

// Timetable period start times → end times
const PERIOD_TIMES = {
  '08:00': { end: '08:50', label: 1 },
  '08:50': { end: '09:40', label: 2 },
  '09:50': { end: '10:40', label: 3 },
  '10:40': { end: '11:30', label: 4 },
  '13:10': { end: '14:00', label: 5 },
  '14:00': { end: '14:50', label: 6 },
  '14:50': { end: '15:40', label: 7 },
  '15:40': { end: '16:00', label: 8 }, // Extra class (20 min)
};

/**
 * Gets current IST time as HH:MM and day name.
 */
function getISTNow() {
  const now = new Date();
  const istOffset = 5 * 60 + 30; // minutes
  const istMs = now.getTime() + istOffset * 60 * 1000;
  const istDate = new Date(istMs);

  const hh = String(istDate.getUTCHours()).padStart(2, '0');
  const mm = String(istDate.getUTCMinutes()).padStart(2, '0');
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const dayName = days[istDate.getUTCDay()];

  return { time: `${hh}:${mm}`, dayName, istDate };
}

/**
 * Convert "HH:MM" string to total minutes since midnight.
 */
function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Auto-start sessions for timetable entries whose time slot just began.
 */
async function autoStartSessions(io) {
  const { time, dayName } = getISTNow();

  const matchedPeriod = PERIOD_TIMES[time];
  if (!matchedPeriod) return; // not a class start minute

  console.log(`⏰ [ClassScheduler] ${dayName} ${time} — checking timetable for auto-start...`);

  try {
    const ttRes = await pool.query(`
      SELECT t.*, f.id as fac_id, u.name as faculty_name
      FROM timetable t
      JOIN faculty f ON f.id = t.faculty_id
      JOIN users u ON u.id = f.user_id
      WHERE t.day = $1
        AND t.time_slot LIKE $2
    `, [dayName, `${time}%`]);

    for (const tt of ttRes.rows) {
      // Skip if a non-closed session already exists for this faculty TODAY
      const existing = await pool.query(`
        SELECT id FROM sessions
        WHERE faculty_id = $1
          AND timetable_id = $2
          AND status != 'closed'
          AND start_time >= CURRENT_DATE
      `, [tt.fac_id, tt.id]);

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
 * Auto-close sessions whose 50-minute period has ended.
 * Checks all non-closed sessions and closes any where the timetable
 * end time has passed in IST today.
 */
async function autoCloseSessions(io) {
  const { time: nowTime, dayName, istDate } = getISTNow();
  const nowMin = toMinutes(nowTime);

  try {
    // Find all non-closed sessions started today that have a timetable reference
    const activeSessions = await pool.query(`
      SELECT s.*, t.time_slot, t.section, t.department,
             u.name as faculty_name
      FROM sessions s
      JOIN timetable t ON t.id = s.timetable_id
      JOIN faculty f ON f.id = s.faculty_id
      JOIN users u ON u.id = f.user_id
      WHERE s.status != 'closed'
        AND s.start_time >= CURRENT_DATE
    `);

    for (const session of activeSessions.rows) {
      const slotStart = session.time_slot.split('-')[0].trim(); // e.g. "08:00"
      const period = PERIOD_TIMES[slotStart];
      if (!period) continue;

      const endMin = toMinutes(period.end); // e.g. 530 for "08:50"

      // Close if current IST time is at or past the period end time
      if (nowMin >= endMin) {
        // Close session
        await pool.query(`
          UPDATE sessions
          SET status = 'closed', end_time = NOW()
          WHERE id = $1
        `, [session.id]);

        // Notify students and faculty via socket
        const room = `section_${session.section}_${session.department}`;
        if (io) {
          io.to(room).emit('session:auto_closed', {
            session_id: session.id,
            subject: session.subject,
          });
          io.to(`session_${session.id}`).emit('session:auto_closed', {
            session_id: session.id,
            subject: session.subject,
          });
        }

        console.log(`🔒 [ClassScheduler] Auto-closed session ${session.id}: "${session.subject}" (period ended at ${period.end} IST)`);
      }
    }
  } catch (err) {
    console.error('❌ [ClassScheduler] autoCloseSessions error:', err.message);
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
  cron.schedule('* * * * *', async () => {
    await autoStartSessions(io);
    await autoCloseSessions(io);
    await closeExpiredWindows(io);
  }, {
    timezone: 'Asia/Kolkata',
  });

  console.log('📅 [ClassScheduler] Started — auto-starting & auto-closing classes per SRM timetable (IST)');
}

module.exports = { startClassScheduler, getISTNow, toMinutes, PERIOD_TIMES };

