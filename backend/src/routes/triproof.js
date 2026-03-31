const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getSessionSheet, confirmManual, getMyStatus, getMyActiveSession,
  getAllLiveSessions, revokeAttendance, restoreAttendance, finalizeSession,
} = require('../controllers/triproofController');

// ── Faculty routes ──────────────────────────────────────────
router.get('/session/:id',
  authenticate, authorize('faculty', 'admin'),
  getSessionSheet
);
router.post('/session/:id/finalize',
  authenticate, authorize('faculty', 'admin'),
  finalizeSession
);

// ── Student routes ──────────────────────────────────────────
router.post('/manual',
  authenticate, authorize('student'),
  confirmManual
);
router.get('/my-active-session',
  authenticate, authorize('student'),
  getMyActiveSession
);
router.get('/my-status/:session_id',
  authenticate, authorize('student'),
  getMyStatus
);

// ── Admin routes ────────────────────────────────────────────
router.get('/admin/live',
  authenticate, authorize('admin'),
  getAllLiveSessions
);
router.post('/admin/revoke',
  authenticate, authorize('admin'),
  revokeAttendance
);
router.post('/admin/restore',
  authenticate, authorize('admin'),
  restoreAttendance
);

module.exports = router;
