const pool = require('../config/db');
const { scheduleBLE } = require('../services/bleScheduler');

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

module.exports = {
  startSession, startAttendance, endSession,
  getMySessions, getSessionStudents, markAttendance,
  getMyTimetable, getODRequests,
};
