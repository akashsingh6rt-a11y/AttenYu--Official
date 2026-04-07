const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  startSession, startAttendance, endSession,
  getMySessions, getSessionStudents, markAttendance,
  getMyTimetable, getODRequests,
  openInAppAuth, getAttendanceAnalytics,
  getAvailableClassrooms, updateClassroomVenue,
} = require('../controllers/facultyController');

const guard = [authenticate, authorize('faculty', 'admin')];

router.post('/start-session', ...guard, startSession);
router.post('/start-attendance', ...guard, startAttendance);
router.post('/inapp-auth', ...guard, openInAppAuth);
router.post('/end-session', ...guard, endSession);
router.get('/sessions', ...guard, getMySessions);
router.get('/sessions/:id/students', ...guard, getSessionStudents);
router.post('/mark-attendance', ...guard, markAttendance);
router.get('/timetable', ...guard, getMyTimetable);
router.get('/classrooms', ...guard, getAvailableClassrooms);
router.patch('/timetable/:id/venue', ...guard, updateClassroomVenue);
router.get('/od-requests', ...guard, getODRequests);
router.get('/attendance-analytics', ...guard, getAttendanceAnalytics);

module.exports = router;

