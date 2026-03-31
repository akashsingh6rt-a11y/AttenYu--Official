const pool = require('../config/db');
const { computeFinalStatus } = require('../services/bleScheduler');

// ─────────────────────────────────────────────────────────────
// FACULTY → GET /api/triproof/session/:id
// Full TriProof attendance sheet for a session
// ─────────────────────────────────────────────────────────────
const getSessionSheet = async (req, res) => {
  const { id } = req.params;
  try {
    const sheet = await pool.query(`
      SELECT
        ROW_NUMBER() OVER (ORDER BY s.reg_no) AS no,
        u.name,
        s.reg_no,
        s.section,
        s.department,
        tr.student_id,
        tr.id             AS record_id,
        tr.biometric_ok,  tr.biometric_at,
        tr.manual_ok,     tr.manual_at,
        tr.ble1_ok,       tr.ble1_at,
        tr.ble2_ok,       tr.ble2_at,
        tr.ble3_ok,       tr.ble3_at,
        tr.final_status,
        tr.revoked,
        tr.revoke_reason,
        tr.revoked_at
      FROM triproof_records tr
      JOIN students s ON s.id = tr.student_id
      JOIN users    u ON u.id = s.user_id
      WHERE tr.session_id = $1
      ORDER BY s.reg_no
    `, [id]);

    const session = await pool.query(`
      SELECT se.*, u.name AS faculty_name
      FROM   sessions se
      JOIN   faculty  f  ON f.id  = se.faculty_id
      JOIN   users    u  ON u.id  = f.user_id
      WHERE  se.id = $1
    `, [id]);

    res.json({ sheet: sheet.rows, session: session.rows[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch TriProof sheet' });
  }
};

// ─────────────────────────────────────────────────────────────
// STUDENT → POST /api/triproof/manual
// Student clicks "I am Present"
// ─────────────────────────────────────────────────────────────
const confirmManual = async (req, res) => {
  const { session_id } = req.body;
  if (!session_id) return res.status(400).json({ error: 'session_id is required' });

  try {
    const studentRes = await pool.query(
      'SELECT id FROM students WHERE user_id=$1', [req.user.id]
    );
    if (!studentRes.rows.length)
      return res.status(404).json({ error: 'Student not found' });
    const student_id = studentRes.rows[0].id;

    // Session must be open
    const sessionRes = await pool.query(
      "SELECT * FROM sessions WHERE id=$1 AND status='attendance_open' AND attendance_window_end > NOW()",
      [session_id]
    );
    if (!sessionRes.rows.length)
      return res.status(400).json({ error: 'Attendance window is not open' });

    // Student must be enrolled in this session
    const rec = await pool.query(
      'SELECT id, manual_ok FROM triproof_records WHERE session_id=$1 AND student_id=$2',
      [session_id, student_id]
    );
    if (!rec.rows.length)
      return res.status(403).json({ error: 'You are not enrolled in this session' });
    if (rec.rows[0].manual_ok)
      return res.status(409).json({ error: 'Already confirmed presence' });

    // Mark manual_ok
    await pool.query(
      'UPDATE triproof_records SET manual_ok=true, manual_at=NOW(), updated_at=NOW() WHERE session_id=$1 AND student_id=$2',
      [session_id, student_id]
    );

    // Notify faculty dashboard in real-time
    req.io.to(`session_${session_id}`).emit('triproof:manual_confirmed', {
      session_id, student_id, name: req.user.name,
    });

    res.json({ message: 'Presence confirmed! ✅' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to confirm presence' });
  }
};

// ─────────────────────────────────────────────────────────────
// STUDENT → GET /api/triproof/my-status/:session_id
// Student's own check status for a specific session
// ─────────────────────────────────────────────────────────────
const getMyStatus = async (req, res) => {
  const { session_id } = req.params;
  try {
    const studentRes = await pool.query(
      'SELECT id FROM students WHERE user_id=$1', [req.user.id]
    );
    if (!studentRes.rows.length)
      return res.status(404).json({ error: 'Student not found' });
    const student_id = studentRes.rows[0].id;

    const rec = await pool.query(
      'SELECT * FROM triproof_records WHERE session_id=$1 AND student_id=$2',
      [session_id, student_id]
    );
    const session = await pool.query(`
      SELECT se.*, u.name AS faculty_name
      FROM sessions se
      JOIN faculty f ON f.id = se.faculty_id
      JOIN users   u ON u.id = f.user_id
      WHERE se.id = $1
    `, [session_id]);

    res.json({ record: rec.rows[0] || null, session: session.rows[0] || null });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch status' });
  }
};

// ─────────────────────────────────────────────────────────────
// STUDENT → GET /api/triproof/my-active-session
// Current active session + student's triproof record for it
// ─────────────────────────────────────────────────────────────
const getMyActiveSession = async (req, res) => {
  try {
    const studentRes = await pool.query(
      'SELECT id, section, department FROM students WHERE user_id=$1', [req.user.id]
    );
    if (!studentRes.rows.length)
      return res.status(404).json({ error: 'Student not found' });
    const { id: student_id, section, department } = studentRes.rows[0];

    const sessionRes = await pool.query(`
      SELECT se.*, u.name AS faculty_name
      FROM   sessions se
      JOIN   faculty  f  ON f.id  = se.faculty_id
      JOIN   users    u  ON u.id  = f.user_id
      WHERE  se.section=$1 AND se.department=$2 AND se.status != 'closed'
      ORDER  BY se.start_time DESC
      LIMIT  1
    `, [section, department]);

    if (!sessionRes.rows.length)
      return res.json({ session: null, record: null });

    const session = sessionRes.rows[0];
    const recRes = await pool.query(
      'SELECT * FROM triproof_records WHERE session_id=$1 AND student_id=$2',
      [session.id, student_id]
    );

    res.json({ session, record: recRes.rows[0] || null });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch active session' });
  }
};

// ─────────────────────────────────────────────────────────────
// ADMIN → GET /api/triproof/admin/live
// All currently active sessions with check counters
// ─────────────────────────────────────────────────────────────
const getAllLiveSessions = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        se.*,
        u.name AS faculty_name,
        COUNT(tr.id)                                              AS total_enrolled,
        COUNT(tr.id) FILTER (WHERE tr.final_status='present')   AS present_count,
        COUNT(tr.id) FILTER (WHERE tr.final_status='absent')    AS absent_count,
        COUNT(tr.id) FILTER (WHERE tr.final_status='pending')   AS pending_count,
        COUNT(tr.id) FILTER (WHERE tr.biometric_ok)             AS bio_count,
        COUNT(tr.id) FILTER (WHERE tr.manual_ok)                AS manual_count
      FROM   sessions se
      JOIN   faculty  f  ON f.id  = se.faculty_id
      JOIN   users    u  ON u.id  = f.user_id
      LEFT JOIN triproof_records tr ON tr.session_id = se.id
      WHERE  se.status != 'closed'
      GROUP  BY se.id, u.name
      ORDER  BY se.start_time DESC
    `);
    res.json({ sessions: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch live sessions' });
  }
};

// ─────────────────────────────────────────────────────────────
// ADMIN → POST /api/triproof/admin/revoke
// Revoke a student's attendance in a session
// ─────────────────────────────────────────────────────────────
const revokeAttendance = async (req, res) => {
  const { session_id, student_id, reason } = req.body;
  if (!session_id || !student_id)
    return res.status(400).json({ error: 'session_id and student_id required' });
  try {
    await pool.query(`
      UPDATE triproof_records
      SET    revoked=true, revoked_by=$1, revoke_reason=$2, revoked_at=NOW(),
             final_status='absent', updated_at=NOW()
      WHERE  session_id=$3 AND student_id=$4
    `, [req.user.id, reason || null, session_id, student_id]);
    res.json({ message: 'Attendance revoked' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to revoke attendance' });
  }
};

// ─────────────────────────────────────────────────────────────
// ADMIN → POST /api/triproof/admin/restore
// Restore a previously revoked attendance
// ─────────────────────────────────────────────────────────────
const restoreAttendance = async (req, res) => {
  const { session_id, student_id } = req.body;
  try {
    // Clear revocation flags
    await pool.query(`
      UPDATE triproof_records
      SET    revoked=false, revoked_by=NULL, revoke_reason=NULL, revoked_at=NULL,
             updated_at=NOW()
      WHERE  session_id=$1 AND student_id=$2
    `, [session_id, student_id]);

    // Recompute final_status based on current checks
    const recRes = await pool.query(
      'SELECT * FROM triproof_records WHERE session_id=$1 AND student_id=$2',
      [session_id, student_id]
    );
    if (recRes.rows[0]) {
      const r = recRes.rows[0];
      const blePass = [r.ble1_ok, r.ble2_ok, r.ble3_ok].filter(Boolean).length >= 2;
      const isPresent = r.biometric_ok && r.manual_ok && blePass;
      await pool.query(
        "UPDATE triproof_records SET final_status=$1 WHERE session_id=$2 AND student_id=$3",
        [isPresent ? 'present' : 'absent', session_id, student_id]
      );
    }
    res.json({ message: 'Attendance restored' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to restore attendance' });
  }
};

// ─────────────────────────────────────────────────────────────
// FACULTY → POST /api/triproof/session/:id/finalize
// Manually trigger final status computation (e.g., at end of session)
// ─────────────────────────────────────────────────────────────
const finalizeSession = async (req, res) => {
  const { id } = req.params;
  try {
    await computeFinalStatus(req.io, id);
    res.json({ message: 'Session attendance finalized' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to finalize session' });
  }
};

module.exports = {
  getSessionSheet, confirmManual, getMyStatus, getMyActiveSession,
  getAllLiveSessions, revokeAttendance, restoreAttendance, finalizeSession,
};
