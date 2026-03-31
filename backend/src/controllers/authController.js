const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * POST /api/auth/login
 * Authenticates user and returns JWT token
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user by email
    const result = await pool.query(
      'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Fetch role-specific profile data
    let profile = null;
    if (user.role === 'student') {
      const studentResult = await pool.query(
        'SELECT s.id as student_id, s.reg_no, s.department, s.section FROM students s WHERE s.user_id = $1',
        [user.id]
      );
      profile = studentResult.rows[0] || null;
    } else if (user.role === 'faculty') {
      const facultyResult = await pool.query(
        'SELECT f.id as faculty_id, f.department, f.subject_specialization FROM faculty f WHERE f.user_id = $1',
        [user.id]
      );
      profile = facultyResult.rows[0] || null;
    }

    // ── TriProof: auto-log biometric on student login ──────────────
    if (user.role === 'student' && profile) {
      // Fire-and-forget: does not block the login response
      pool.query(
        'INSERT INTO biometric_logs (user_id, date) VALUES ($1, CURRENT_DATE) ON CONFLICT (user_id, date) DO NOTHING',
        [user.id]
      ).then(async () => {
        // If there's an active session for this student's section, mark biometric_ok
        const activeSessions = await pool.query(
          "SELECT id FROM sessions WHERE section=$1 AND department=$2 AND status != 'closed'",
          [profile.section, profile.department]
        );
        for (const s of activeSessions.rows) {
          await pool.query(
            `UPDATE triproof_records
             SET biometric_ok=true, biometric_at=NOW(), updated_at=NOW()
             WHERE session_id=$1 AND student_id=$2`,
            [s.id, profile.student_id]
          );
        }
      }).catch((e) => console.error('Biometric log error:', e.message));
    }
    // ──────────────────────────────────────────────────────────────

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        ...profile,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET /api/auth/me
 * Returns authenticated user's profile
 */
const getMe = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('GetMe error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { login, getMe };
