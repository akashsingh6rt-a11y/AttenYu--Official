const pool = require('../config/db');
const { scheduleBLE } = require('../services/bleScheduler');
const { getISTNow, toMinutes, PERIOD_TIMES } = require('../services/classScheduler');

// ─────────────────────────────────────────────
// SESSION MANAGEMENT
// ─────────────────────────────────────────────

/** POST /api/faculty/start-session */
const startSession = async (req, res) => {
  const { subject, classroom, section, department, timetable_id } = req.body;
  if (!subject || !classroom || !section || !department) {
    return res.status(400).json({ error: 'Subject, classroom, section and department are required' });
  }
  try {
    const facultyRes = await pool.query('SELECT id FROM faculty WHERE user_id=$1', [req.user.id]);
    if (!facultyRes.rows.length) return res.status(404).json({ error: 'Faculty profile not found' });
    const faculty_id = facultyRes.rows[0].id;

    // ── Time-window enforcement ────────────────────────────────────
    // If a timetable_id is provided, check that we are currently within
    // the 50-minute window of that slot (IST). Reject if too early or too late.
    if (timetable_id) {
      const ttRow = await pool.query('SELECT time_slot, day FROM timetable WHERE id=$1', [timetable_id]);
      if (ttRow.rows.length) {
        const { time_slot, day } = ttRow.rows[0];
        const { time: nowTime, dayName } = getISTNow();
        const nowMin = toMinutes(nowTime);

        // Must be the correct weekday
        if (dayName !== day) {
          return res.status(403).json({
            error: `This class is scheduled for ${day}. You cannot start it on ${dayName}.`,
          });
        }

        // Parse slot start (e.g. "08:00" from "08:00-08:50")
        const slotStart = time_slot.split('-')[0].trim();
        const startMin = toMinutes(slotStart);
        const period = PERIOD_TIMES[slotStart];
        const endMin = period ? toMinutes(period.end) : startMin + 50;

        if (nowMin < startMin) {
          const minsLeft = startMin - nowMin;
          return res.status(403).json({
            error: `This class hasn't started yet. It begins at ${slotStart} IST (${minsLeft} minutes from now).`,
          });
        }
        if (nowMin >= endMin) {
          return res.status(403).json({
            error: `This class period has already ended (ended at ${period?.end || slotStart} IST). Sessions cannot be started for past periods.`,
          });
        }
        // ✅ Within window — allow through
      }
    }
    // ──────────────────────────────────────────────────────────────

    // Check for existing open session
    const existing = await pool.query(
      "SELECT id FROM sessions WHERE faculty_id=$1 AND status != 'closed'",
      [faculty_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'You already have an active session. End it first.' });
    }

    const result = await pool.query(
      `INSERT INTO sessions (faculty_id, timetable_id, subject, classroom, section, department)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [faculty_id, timetable_id || null, subject, classroom, section, department]
    );

    // Pre-populate OLD attendance records (existing behaviour)
    await pool.query(`
      INSERT INTO attendance (student_id, session_id, status)
      SELECT s.id, $1, 'absent'
      FROM students s
      WHERE s.section = $2 AND s.department = $3
      ON CONFLICT DO NOTHING
    `, [result.rows[0].id, section, department]);

    // ── TriProof: pre-populate triproof_records ─────────────────
    await pool.query(`
      INSERT INTO triproof_records (session_id, student_id)
      SELECT $1, s.id FROM students s
      WHERE s.section=$2 AND s.department=$3
      ON CONFLICT DO NOTHING
    `, [result.rows[0].id, section, department]);

    // Set biometric_ok for students who already logged in today
    await pool.query(`
      UPDATE triproof_records tr
      SET biometric_ok=true, biometric_at=NOW()
      FROM students s
      JOIN biometric_logs bl ON bl.user_id=s.user_id AND bl.date=CURRENT_DATE
      WHERE tr.session_id=$1 AND tr.student_id=s.id
    `, [result.rows[0].id]);

    // Start the BLE auto-fire scheduler
    scheduleBLE(req.io, result.rows[0]);
    // ───────────────────────────────────────────────────────────

    res.status(201).json({ session: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to start session' });
  }
};

/** POST /api/faculty/start-attendance */
const startAttendance = async (req, res) => {
  const { session_id, duration_minutes } = req.body;
  const duration = duration_minutes || 7;
  try {
    const facultyRes = await pool.query('SELECT id FROM faculty WHERE user_id=$1', [req.user.id]);
    const faculty_id = facultyRes.rows[0]?.id;

    const sessionRes = await pool.query(
      'SELECT * FROM sessions WHERE id=$1 AND faculty_id=$2',
      [session_id, faculty_id]
    );
    if (!sessionRes.rows.length) return res.status(404).json({ error: 'Session not found' });

    const windowEnd = new Date(Date.now() + duration * 60 * 1000);
    await pool.query(
      `UPDATE sessions SET status='attendance_open', attendance_window_start=NOW(), attendance_window_end=$1, duration_minutes=$2 WHERE id=$3`,
      [windowEnd, duration, session_id]
    );

    const session = { ...sessionRes.rows[0], attendance_window_end: windowEnd, duration_minutes: duration };
    
    // Emit socket event (handled in socket layer — we just return session data here)
    req.io.to(`section_${session.section}_${session.department}`).emit('attendance:start', {
      session_id,
      subject: session.subject,
      duration_minutes: duration,
      window_end: windowEnd,
    });

    res.json({ message: 'Attendance window opened', session });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to start attendance' });
  }
};

/** POST /api/faculty/end-session */
const endSession = async (req, res) => {
  const { session_id } = req.body;
  try {
    const facultyRes = await pool.query('SELECT id FROM faculty WHERE user_id=$1', [req.user.id]);
    const faculty_id = facultyRes.rows[0]?.id;

    await pool.query(
      "UPDATE sessions SET status='closed', end_time=NOW() WHERE id=$1 AND faculty_id=$2",
      [session_id, faculty_id]
    );

    req.io.to(`session_${session_id}`).emit('attendance:closed', { session_id });
    res.json({ message: 'Session ended' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to end session' });
  }
};

/** GET /api/faculty/sessions */
const getMySessions = async (req, res) => {
  try {
    const facultyRes = await pool.query('SELECT id FROM faculty WHERE user_id=$1', [req.user.id]);
    const faculty_id = facultyRes.rows[0]?.id;
    const result = await pool.query(
      'SELECT * FROM sessions WHERE faculty_id=$1 ORDER BY start_time DESC LIMIT 20',
      [faculty_id]
    );
    res.json({ sessions: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
};

/** GET /api/faculty/sessions/:id/students */
const getSessionStudents = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.name, s.reg_no, s.section,
             a.id as attendance_id, a.status, a.confirmed_at, a.override_reason
      FROM attendance a
      JOIN students s ON s.id = a.student_id
      JOIN users u ON u.id = s.user_id
      WHERE a.session_id = $1
      ORDER BY s.reg_no
    `, [req.params.id]);
    res.json({ students: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch session students' });
  }
};

/** POST /api/faculty/mark-attendance (manual override) */
const markAttendance = async (req, res) => {
  const { session_id, student_id, status, reason } = req.body;
  const validStatuses = ['present', 'absent', 'late', 'od'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  try {
    await pool.query(`
      INSERT INTO attendance (student_id, session_id, status, override_reason, confirmed_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (student_id, session_id)
      DO UPDATE SET status=$3, override_reason=$4, confirmed_at=NOW()
    `, [student_id, session_id, status, reason || null]);

    // Notify student
    const studentRes = await pool.query('SELECT user_id FROM students WHERE id=$1', [student_id]);
    if (studentRes.rows.length) {
      const sessionRes = await pool.query('SELECT subject FROM sessions WHERE id=$1', [session_id]);
      await pool.query(
        'INSERT INTO notifications (user_id, message, type) VALUES ($1,$2,$3)',
        [studentRes.rows[0].user_id, `Your attendance for ${sessionRes.rows[0]?.subject} has been marked as ${status}.`, 'info']
      );
    }

    req.io.to(`session_${session_id}`).emit('attendance:updated', { student_id, session_id, status });
    res.json({ message: 'Attendance marked' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to mark attendance' });
  }
};

/** GET /api/faculty/timetable */
const getMyTimetable = async (req, res) => {
  try {
    const facultyRes = await pool.query('SELECT id FROM faculty WHERE user_id=$1', [req.user.id]);
    const faculty_id = facultyRes.rows[0]?.id;
    const result = await pool.query(
      'SELECT * FROM timetable WHERE faculty_id=$1 ORDER BY day, time_slot',
      [faculty_id]
    );
    res.json({ timetable: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch timetable' });
  }
};

/** GET /api/faculty/classrooms — list of all available classrooms */
const getAvailableClassrooms = async (req, res) => {
  try {
    const dbRooms = await pool.query('SELECT DISTINCT classroom FROM timetable ORDER BY classroom');
    const dbList = dbRooms.rows.map(r => r.classroom);
    const STATIC_ROOMS = [
      'BMS 902', 'BMS 952', 'Admin Block 101', 'B-III 101',
      'CS Lab 1', 'CS Lab 2', 'Exam Hall A', 'Exam Hall B',
      'Seminar Hall', 'Mini Auditorium',
    ];
    const merged = [...new Set([...STATIC_ROOMS, ...dbList])].sort();
    res.json({ classrooms: merged });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch classrooms' });
  }
};

/** PATCH /api/faculty/timetable/:id/venue — faculty changes their classroom */
const updateClassroomVenue = async (req, res) => {
  const { id } = req.params;
  const { classroom } = req.body;
  if (!classroom || !classroom.trim()) {
    return res.status(400).json({ error: 'Classroom is required' });
  }
  try {
    const facultyRes = await pool.query('SELECT id FROM faculty WHERE user_id=$1', [req.user.id]);
    if (!facultyRes.rows.length) return res.status(404).json({ error: 'Faculty profile not found' });
    const faculty_id = facultyRes.rows[0].id;

    // Ownership check — faculty can only edit their own timetable rows
    const ttRes = await pool.query(
      'SELECT * FROM timetable WHERE id=$1 AND faculty_id=$2',
      [id, faculty_id]
    );
    if (!ttRes.rows.length) {
      return res.status(403).json({ error: 'You do not own this timetable entry' });
    }
    const tt = ttRes.rows[0];

    // Block change if a live session is running for this timetable slot
    const liveSession = await pool.query(
      `SELECT id FROM sessions WHERE faculty_id=$1 AND timetable_id=$2 AND status != 'closed'`,
      [faculty_id, id]
    );
    if (liveSession.rows.length > 0) {
      return res.status(409).json({ error: 'Cannot change venue while a live session is in progress for this class.' });
    }

    await pool.query('UPDATE timetable SET classroom=$1 WHERE id=$2', [classroom.trim(), id]);

    // Real-time notify students
    const room = `section_${tt.section}_${tt.department}`;
    req.io.to(room).emit('timetable:venue_updated', {
      timetable_id: parseInt(id),
      subject: tt.subject,
      day: tt.day,
      time_slot: tt.time_slot,
      new_classroom: classroom.trim(),
      faculty_name: req.user.name,
    });

    res.json({ message: 'Classroom updated successfully', classroom: classroom.trim() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update classroom' });
  }
};

/** GET /api/faculty/od-requests */
const getODRequests = async (req, res) => {
  try {
    // NOTE: faculty table has no 'section' column — we show all approved ODs
    const result = await pool.query(`
      SELECT od.*, u.name as student_name, s.reg_no, s.section, s.department
      FROM od_requests od
      JOIN students s ON s.id = od.student_id
      JOIN users u ON u.id = s.user_id
      WHERE od.status = 'approved'
      ORDER BY od.start_date DESC
    `);
    res.json({ requests: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch OD requests' });
  }
};

/** POST /api/faculty/inapp-auth — opens 10-min in-app auth window */
const openInAppAuth = async (req, res) => {
  const { session_id } = req.body;
  const WINDOW_MINUTES = 10;
  try {
    const facultyRes = await pool.query('SELECT id FROM faculty WHERE user_id=$1', [req.user.id]);
    if (!facultyRes.rows.length) return res.status(404).json({ error: 'Faculty profile not found' });
    const faculty_id = facultyRes.rows[0].id;

    const sessionRes = await pool.query(
      "SELECT * FROM sessions WHERE id=$1 AND faculty_id=$2 AND status != 'closed'",
      [session_id, faculty_id]
    );
    if (!sessionRes.rows.length) return res.status(404).json({ error: 'Active session not found' });

    const windowEnd = new Date(Date.now() + WINDOW_MINUTES * 60 * 1000);
    await pool.query(
      `UPDATE sessions
       SET status='attendance_open',
           attendance_window_start=NOW(),
           attendance_window_end=$1,
           duration_minutes=$2
       WHERE id=$3`,
      [windowEnd, WINDOW_MINUTES, session_id]
    );

    const session = sessionRes.rows[0];

    // Pre-populate absent records for all students in section+dept
    await pool.query(`
      INSERT INTO attendance (student_id, session_id, status)
      SELECT s.id, $1, 'absent'
      FROM students s
      WHERE s.section=$2 AND s.department=$3
      ON CONFLICT DO NOTHING
    `, [session_id, session.section, session.department]);

    // Fetch all student user_ids in this section for DB notifications
    const studentsRes = await pool.query(`
      SELECT s.user_id FROM students s
      WHERE s.section=$1 AND s.department=$2
    `, [session.section, session.department]);

    // Insert DB notification for every student
    for (const row of studentsRes.rows) {
      await pool.query(
        'INSERT INTO notifications (user_id, message, type) VALUES ($1,$2,$3)',
        [row.user_id, `📣 In-App Auth started for ${session.subject}! Mark your presence now (10 minutes).`, 'warning']
      );
    }

    // Broadcast real-time to all students in the section room
    const room = `section_${session.section}_${session.department}`;
    req.io.to(room).emit('inapp:auth_started', {
      session_id,
      subject: session.subject,
      classroom: session.classroom,
      window_end: windowEnd,
      duration_minutes: WINDOW_MINUTES,
    });

    // Also notify faculty monitoring the session
    req.io.to(`session_${session_id}`).emit('inapp:auth_started', {
      session_id,
      subject: session.subject,
      window_end: windowEnd,
    });

    res.json({ message: 'In-App Auth opened', window_end: windowEnd, session_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to open In-App Auth' });
  }
};

/** GET /api/faculty/attendance-analytics — per-student attendance % for charts */
const getAttendanceAnalytics = async (req, res) => {
  try {
    const facultyRes = await pool.query('SELECT id, department FROM faculty WHERE user_id=$1', [req.user.id]);
    if (!facultyRes.rows.length) return res.status(404).json({ error: 'Faculty profile not found' });
    const faculty_id = facultyRes.rows[0].id;

    // Get the section(s) this faculty teaches
    const ttRes = await pool.query(
      'SELECT DISTINCT section, department FROM timetable WHERE faculty_id=$1',
      [faculty_id]
    );

    if (!ttRes.rows.length) return res.json({ students: [], summary: { above90: 0, above80: 0, below75: 0, good: 0 } });

    // Use first section+dept (most faculty have one)
    const { section, department } = ttRes.rows[0];

    const result = await pool.query(`
      SELECT
        u.name,
        s.reg_no,
        s.id as student_id,
        COUNT(a.id)                                                          AS total_sessions,
        COUNT(a.id) FILTER (WHERE a.status IN ('present','od'))              AS attended,
        COUNT(a.id) FILTER (WHERE a.status = 'absent')                       AS absent,
        ROUND(
          COUNT(a.id) FILTER (WHERE a.status IN ('present','od'))::numeric /
          NULLIF(COUNT(a.id), 0) * 100, 1
        )                                                                    AS percentage
      FROM students s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN attendance a ON a.student_id = s.id
      WHERE s.section=$1 AND s.department=$2
      GROUP BY u.name, s.reg_no, s.id
      ORDER BY percentage DESC NULLS LAST
    `, [section, department]);

    const students = result.rows.map(r => ({
      ...r,
      percentage: parseFloat(r.percentage) || 0,
    }));

    const summary = {
      above90:  students.filter(s => s.percentage >= 90).length,
      above80:  students.filter(s => s.percentage >= 80 && s.percentage < 90).length,
      above75:  students.filter(s => s.percentage >= 75 && s.percentage < 80).length,
      below75:  students.filter(s => s.percentage < 75).length,
    };

    // Subject-wise attendance (for bar chart)
    const subjectRes = await pool.query(`
      SELECT
        se.subject,
        COUNT(DISTINCT a.student_id)                                    AS total_students,
        COUNT(a.id) FILTER (WHERE a.status IN ('present','od'))         AS present_count,
        ROUND(
          COUNT(a.id) FILTER (WHERE a.status IN ('present','od'))::numeric /
          NULLIF(COUNT(a.id), 0) * 100, 1
        )                                                               AS avg_attendance
      FROM sessions se
      JOIN attendance a ON a.session_id = se.id
      JOIN students st ON st.id = a.student_id
      WHERE se.faculty_id = $1
        AND st.section = $2 AND st.department = $3
        AND se.status = 'closed'
      GROUP BY se.subject
      ORDER BY avg_attendance DESC
    `, [faculty_id, section, department]);

    res.json({
      students,
      summary,
      section,
      department,
      subject_stats: subjectRes.rows.map(r => ({ ...r, avg_attendance: parseFloat(r.avg_attendance) || 0 })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

module.exports = {
  startSession, startAttendance, endSession,
  getMySessions, getSessionStudents, markAttendance,
  getMyTimetable, getODRequests,
  openInAppAuth, getAttendanceAnalytics,
  getAvailableClassrooms, updateClassroomVenue,
};
