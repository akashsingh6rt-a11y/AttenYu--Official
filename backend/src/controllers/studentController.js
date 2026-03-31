const pool = require('../config/db');

/** GET /api/student/profile */
const getProfile = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.created_at,
             s.id as student_id, s.reg_no, s.department, s.section
      FROM users u
      JOIN students s ON s.user_id = u.id
      WHERE u.id = $1
    `, [req.user.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Profile not found' });
    res.json({ profile: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

/** GET /api/student/timetable */
const getTimetable = async (req, res) => {
  try {
    const studentRes = await pool.query(
      'SELECT section, department FROM students WHERE user_id=$1', [req.user.id]
    );
    if (!studentRes.rows.length) return res.status(404).json({ error: 'Student not found' });
    const { section, department } = studentRes.rows[0];

    const result = await pool.query(`
      SELECT t.*, u.name as faculty_name
      FROM timetable t
      JOIN faculty f ON f.id = t.faculty_id
      JOIN users u ON u.id = f.user_id
      WHERE t.section=$1 AND t.department=$2
      ORDER BY t.day, t.time_slot
    `, [section, department]);
    res.json({ timetable: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch timetable' });
  }
};

/** GET /api/student/attendance */
const getAttendance = async (req, res) => {
  try {
    const studentRes = await pool.query('SELECT id FROM students WHERE user_id=$1', [req.user.id]);
    if (!studentRes.rows.length) return res.status(404).json({ error: 'Student not found' });
    const student_id = studentRes.rows[0].id;

    const records = await pool.query(`
      SELECT a.status, a.confirmed_at, a.override_reason,
             se.subject, se.classroom, se.start_time, se.section
      FROM attendance a
      JOIN sessions se ON se.id = a.session_id
      WHERE a.student_id=$1
      ORDER BY se.start_time DESC
    `, [student_id]);

    const stats = await pool.query(`
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE a.status IN ('present','od')) as attended,
        COUNT(*) FILTER (WHERE a.status='absent') as absent_count,
        ROUND(COUNT(*) FILTER (WHERE a.status IN ('present','od'))::numeric / NULLIF(COUNT(*),0)*100,1) as percentage
      FROM attendance a
      WHERE a.student_id=$1
    `, [student_id]);

    res.json({ records: records.rows, stats: stats.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
};

/** POST /api/student/confirm-attendance */
const confirmAttendance = async (req, res) => {
  const { session_id } = req.body;
  try {
    const studentRes = await pool.query('SELECT id, section, department FROM students WHERE user_id=$1', [req.user.id]);
    if (!studentRes.rows.length) return res.status(404).json({ error: 'Student not found' });
    const { id: student_id } = studentRes.rows[0];

    // Check session is still open
    const sessionRes = await pool.query(
      "SELECT * FROM sessions WHERE id=$1 AND status='attendance_open' AND attendance_window_end > NOW()",
      [session_id]
    );
    if (!sessionRes.rows.length) {
      return res.status(400).json({ error: 'Attendance window is closed or session not found' });
    }

    // Mark or update attendance as present
    await pool.query(`
      INSERT INTO attendance (student_id, session_id, status, confirmed_at)
      VALUES ($1,$2,'present',NOW())
      ON CONFLICT (student_id, session_id)
      DO UPDATE SET status='present', confirmed_at=NOW()
      WHERE attendance.status = 'absent'
    `, [student_id, session_id]);

    // Notify faculty's session room
    req.io.to(`session_${session_id}`).emit('attendance:confirmed', {
      student_id,
      session_id,
      status: 'present',
      name: req.user.name,
    });

    res.json({ message: 'Attendance confirmed! You are marked Present.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to confirm attendance' });
  }
};

/** POST /api/student/od-request */
const submitODRequest = async (req, res) => {
  const { reason, start_date, end_date } = req.body;
  const file_url = req.file ? `/uploads/${req.file.filename}` : null;

  if (!reason || !start_date || !end_date) {
    return res.status(400).json({ error: 'Reason, start date and end date are required' });
  }
  try {
    const studentRes = await pool.query('SELECT id FROM students WHERE user_id=$1', [req.user.id]);
    if (!studentRes.rows.length) return res.status(404).json({ error: 'Student not found' });

    await pool.query(
      'INSERT INTO od_requests (student_id, reason, file_url, start_date, end_date) VALUES ($1,$2,$3,$4,$5)',
      [studentRes.rows[0].id, reason, file_url, start_date, end_date]
    );
    res.status(201).json({ message: 'OD request submitted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit OD request' });
  }
};

/** GET /api/student/od-requests */
const getMyODRequests = async (req, res) => {
  try {
    const studentRes = await pool.query('SELECT id FROM students WHERE user_id=$1', [req.user.id]);
    const result = await pool.query(
      'SELECT * FROM od_requests WHERE student_id=$1 ORDER BY created_at DESC',
      [studentRes.rows[0].id]
    );
    res.json({ requests: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch OD requests' });
  }
};

/** GET /api/student/notifications */
const getNotifications = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    // Mark all as read
    await pool.query('UPDATE notifications SET is_read=TRUE WHERE user_id=$1 AND is_read=FALSE', [req.user.id]);
    res.json({ notifications: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

module.exports = {
  getProfile, getTimetable, getAttendance,
  confirmAttendance, submitODRequest, getMyODRequests, getNotifications,
};
