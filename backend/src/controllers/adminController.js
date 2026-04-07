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

/** PATCH /api/admin/timetable/:id/venue — admin changes any classroom */
const updateTimetableVenue = async (req, res) => {
  const { id } = req.params;
  const { classroom } = req.body;
  if (!classroom || !classroom.trim()) {
    return res.status(400).json({ error: 'Classroom is required' });
  }
  try {
    const ttRes = await pool.query(
      `SELECT t.*, u.name as faculty_name FROM timetable t
       JOIN faculty f ON f.id = t.faculty_id
       JOIN users u ON u.id = f.user_id
       WHERE t.id=$1`, [id]
    );
    if (!ttRes.rows.length) return res.status(404).json({ error: 'Timetable entry not found' });
    const tt = ttRes.rows[0];

    // Block if a live session is currently running for this slot
    const liveSession = await pool.query(
      `SELECT id FROM sessions WHERE faculty_id=$1 AND timetable_id=$2 AND status != 'closed'`,
      [tt.faculty_id, id]
    );
    if (liveSession.rows.length > 0) {
      return res.status(409).json({ error: 'Cannot change venue while a live session is in progress.' });
    }

    await pool.query('UPDATE timetable SET classroom=$1 WHERE id=$2', [classroom.trim(), id]);

    // Notify students in real-time
    const room = `section_${tt.section}_${tt.department}`;
    req.io.to(room).emit('timetable:venue_updated', {
      timetable_id: parseInt(id),
      subject: tt.subject,
      day: tt.day,
      time_slot: tt.time_slot,
      new_classroom: classroom.trim(),
      faculty_name: tt.faculty_name,
    });

    res.json({ message: 'Classroom updated', classroom: classroom.trim() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update classroom' });
  }
};

/** GET /api/admin/classrooms — shared list of all classrooms */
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

/** GET /api/admin/class-detail?section=D&department=... — full class view */
const getClassDetail = async (req, res) => {
  const { section, department } = req.query;
  if (!section || !department) {
    return res.status(400).json({ error: 'section and department are required' });
  }
  try {
    // Timetable for the class
    const ttRes = await pool.query(`
      SELECT t.*, u.name as faculty_name, f.subject_specialization
      FROM timetable t
      JOIN faculty f ON f.id = t.faculty_id
      JOIN users u ON u.id = f.user_id
      WHERE t.section=$1 AND t.department=$2
      ORDER BY t.day, t.time_slot
    `, [section, department]);

    // All students in this class with per-student attendance stats
    const studentsRes = await pool.query(`
      SELECT
        u.id as user_id,
        u.name, u.email, u.created_at,
        s.id as student_id, s.reg_no, s.section, s.department,
        COUNT(a.id) as total_sessions,
        COUNT(a.id) FILTER (WHERE a.status IN ('present','od')) as attended,
        COUNT(a.id) FILTER (WHERE a.status = 'absent') as absent_count,
        ROUND(
          COUNT(a.id) FILTER (WHERE a.status IN ('present','od'))::numeric /
          NULLIF(COUNT(a.id), 0) * 100, 1
        ) as attendance_pct
      FROM students s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN attendance a ON a.student_id = s.id
      WHERE s.section=$1 AND s.department=$2
      GROUP BY u.id, u.name, u.email, u.created_at, s.id, s.reg_no, s.section, s.department
      ORDER BY s.reg_no
    `, [section, department]);

    // Subject-wise attendance breakdown
    const subjectRes = await pool.query(`
      SELECT
        se.subject,
        COUNT(DISTINCT se.id) as total_sessions,
        COUNT(a.id) FILTER (WHERE a.status IN ('present','od')) as total_present,
        COUNT(a.id) FILTER (WHERE a.status = 'absent') as total_absent,
        ROUND(
          COUNT(a.id) FILTER (WHERE a.status IN ('present','od'))::numeric /
          NULLIF(COUNT(a.id), 0) * 100, 1
        ) as avg_attendance
      FROM sessions se
      JOIN attendance a ON a.session_id = se.id
      JOIN students st ON st.id = a.student_id
      WHERE st.section=$1 AND st.department=$2 AND se.status='closed'
      GROUP BY se.subject
      ORDER BY avg_attendance DESC
    `, [section, department]);

    res.json({
      section,
      department,
      timetable: ttRes.rows,
      students: studentsRes.rows.map(r => ({ ...r, attendance_pct: parseFloat(r.attendance_pct) || 0 })),
      subject_stats: subjectRes.rows.map(r => ({ ...r, avg_attendance: parseFloat(r.avg_attendance) || 0 })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch class detail' });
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
  updateTimetableVenue, getAvailableClassrooms, getClassDetail,
  getODRequests, reviewODRequest,
  getAnalytics,
};
