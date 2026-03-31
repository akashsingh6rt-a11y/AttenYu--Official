const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// ─────────────────────────────────────────────
// STUDENT MANAGEMENT
// ─────────────────────────────────────────────

/** GET /api/admin/students */
const getStudents = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.created_at,
             s.id as student_id, s.reg_no, s.department, s.section
      FROM users u
      JOIN students s ON s.user_id = u.id
      WHERE u.role = 'student'
      ORDER BY s.reg_no
    `);
    res.json({ students: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
};

/** POST /api/admin/students */
const addStudent = async (req, res) => {
  const { name, email, password, reg_no, department, section } = req.body;
  if (!name || !email || !password || !reg_no || !department || !section) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(password, 10);
    const userRes = await client.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id',
      [name, email.toLowerCase(), hash, 'student']
    );
    const userId = userRes.rows[0].id;
    await client.query(
      'INSERT INTO students (user_id, reg_no, department, section) VALUES ($1,$2,$3,$4)',
      [userId, reg_no, department, section]
    );
    await client.query('COMMIT');
    res.status(201).json({ message: 'Student added successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Email or reg number already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to add student' });
  } finally {
    client.release();
  }
};

/** PUT /api/admin/students/:id */
const updateStudent = async (req, res) => {
  const { id } = req.params;
  const { name, email, department, section } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE users SET name=$1, email=$2 WHERE id=$3', [name, email, id]);
    await client.query('UPDATE students SET department=$1, section=$2 WHERE user_id=$3', [department, section, id]);
    await client.query('COMMIT');
    res.json({ message: 'Student updated' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to update student' });
  } finally {
    client.release();
  }
};

/** DELETE /api/admin/students/:id */
const deleteStudent = async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id=$1 AND role=$2', [req.params.id, 'student']);
    res.json({ message: 'Student deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete student' });
  }
};

// ─────────────────────────────────────────────
// FACULTY MANAGEMENT
// ─────────────────────────────────────────────

/** GET /api/admin/faculty */
const getFaculty = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.created_at,
             f.id as faculty_id, f.department, f.subject_specialization
      FROM users u
      JOIN faculty f ON f.user_id = u.id
      WHERE u.role = 'faculty'
      ORDER BY u.name
    `);
    res.json({ faculty: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch faculty' });
  }
};

/** POST /api/admin/faculty */
const addFaculty = async (req, res) => {
  const { name, email, password, department, subject_specialization } = req.body;
  if (!name || !email || !password || !department) {
    return res.status(400).json({ error: 'Name, email, password and department are required' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(password, 10);
    const userRes = await client.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id',
      [name, email.toLowerCase(), hash, 'faculty']
    );
    await client.query(
      'INSERT INTO faculty (user_id, department, subject_specialization) VALUES ($1,$2,$3)',
      [userRes.rows[0].id, department, subject_specialization || null]
    );
    await client.query('COMMIT');
    res.status(201).json({ message: 'Faculty added successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to add faculty' });
  } finally {
    client.release();
  }
};

/** DELETE /api/admin/faculty/:id */
const deleteFaculty = async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id=$1 AND role=$2', [req.params.id, 'faculty']);
    res.json({ message: 'Faculty deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete faculty' });
  }
};

// ─────────────────────────────────────────────
// TIMETABLE MANAGEMENT
// ─────────────────────────────────────────────

/** GET /api/admin/timetable */
const getTimetable = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, u.name as faculty_name, f.department as faculty_dept
      FROM timetable t
      JOIN faculty f ON f.id = t.faculty_id
      JOIN users u ON u.id = f.user_id
      ORDER BY t.department, t.section, t.day, t.time_slot
    `);
    res.json({ timetable: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch timetable' });
  }
};

/** POST /api/admin/timetable */
const createTimetable = async (req, res) => {
  const { subject, faculty_id, classroom, day, time_slot, section, department } = req.body;
  if (!subject || !faculty_id || !classroom || !day || !time_slot || !section || !department) {
    return res.status(400).json({ error: 'All timetable fields are required' });
  }
  try {
    await pool.query(
      'INSERT INTO timetable (subject, faculty_id, classroom, day, time_slot, section, department) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [subject, faculty_id, classroom, day, time_slot, section, department]
    );
    res.status(201).json({ message: 'Timetable entry created' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create timetable entry' });
  }
};

/** DELETE /api/admin/timetable/:id */
const deleteTimetable = async (req, res) => {
  try {
    await pool.query('DELETE FROM timetable WHERE id=$1', [req.params.id]);
    res.json({ message: 'Timetable entry deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete timetable entry' });
  }
};

// ─────────────────────────────────────────────
// OD MANAGEMENT
// ─────────────────────────────────────────────

/** GET /api/admin/od-requests */
const getODRequests = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT od.*, u.name as student_name, s.reg_no, s.department, s.section
      FROM od_requests od
      JOIN students s ON s.id = od.student_id
      JOIN users u ON u.id = s.user_id
      ORDER BY od.created_at DESC
    `);
    res.json({ requests: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch OD requests' });
  }
};

/** PUT /api/admin/od-requests/:id */
const reviewODRequest = async (req, res) => {
  const { status, review_note } = req.body;
  const { id } = req.params;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'UPDATE od_requests SET status=$1, review_note=$2, reviewed_by=$3, updated_at=NOW() WHERE id=$4',
      [status, review_note || null, req.user.id, id]
    );
    // Get student user_id for notification
    const odRes = await client.query(
      'SELECT od.student_id, s.user_id FROM od_requests od JOIN students s ON s.id = od.student_id WHERE od.id=$1',
      [id]
    );
    if (odRes.rows.length > 0) {
      const { user_id } = odRes.rows[0];
      await client.query(
        'INSERT INTO notifications (user_id, message, type) VALUES ($1,$2,$3)',
        [user_id, `Your OD request has been ${status}.${review_note ? ' Note: ' + review_note : ''}`, status === 'approved' ? 'success' : 'error']
      );
    }
    await client.query('COMMIT');
    res.json({ message: `OD request ${status}` });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to review OD request' });
  } finally {
    client.release();
  }
};

// ─────────────────────────────────────────────
// ANALYTICS
// ─────────────────────────────────────────────

/** GET /api/admin/analytics */
const getAnalytics = async (req, res) => {
  try {
    const [totalStudents, totalFaculty, totalSessions, attendanceStats, lowAttendance, odStats] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM students'),
      pool.query('SELECT COUNT(*) FROM faculty'),
      pool.query('SELECT COUNT(*) FROM sessions WHERE status = $1', ['closed']),
      pool.query(`
        SELECT 
          COUNT(*) FILTER (WHERE status='present') as present_count,
          COUNT(*) FILTER (WHERE status='absent') as absent_count,
          COUNT(*) FILTER (WHERE status='od') as od_count,
          COUNT(*) as total_count
        FROM attendance
      `),
      pool.query(`
        SELECT u.name, s.reg_no, s.department, s.section,
          ROUND(
            COUNT(*) FILTER (WHERE a.status IN ('present','od'))::numeric / NULLIF(COUNT(a.id),0) * 100, 1
          ) as attendance_pct
        FROM students s
        JOIN users u ON u.id = s.user_id
        LEFT JOIN attendance a ON a.student_id = s.id
        GROUP BY u.name, s.reg_no, s.department, s.section
        HAVING COUNT(a.id) > 0
        ORDER BY attendance_pct ASC
        LIMIT 10
      `),
      pool.query(`
        SELECT status, COUNT(*) as count FROM od_requests GROUP BY status
      `),
    ]);

    res.json({
      overview: {
        total_students: parseInt(totalStudents.rows[0].count),
        total_faculty: parseInt(totalFaculty.rows[0].count),
        total_sessions: parseInt(totalSessions.rows[0].count),
      },
      attendance: attendanceStats.rows[0],
      low_attendance_students: lowAttendance.rows,
      od_stats: odStats.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

module.exports = {
  getStudents, addStudent, updateStudent, deleteStudent,
  getFaculty, addFaculty, deleteFaculty,
  getTimetable, createTimetable, deleteTimetable,
  getODRequests, reviewODRequest,
  getAnalytics,
};
