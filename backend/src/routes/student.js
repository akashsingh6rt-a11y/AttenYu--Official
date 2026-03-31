const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getProfile, getTimetable, getAttendance,
  confirmAttendance, submitODRequest, getMyODRequests, getNotifications,
} = require('../controllers/studentController');

const guard = [authenticate, authorize('student')];

router.get('/profile', ...guard, getProfile);
router.get('/timetable', ...guard, getTimetable);
router.get('/attendance', ...guard, getAttendance);
router.post('/confirm-attendance', ...guard, confirmAttendance);
router.post('/od-request', authenticate, authorize('student'), upload.single('file'), submitODRequest);
router.get('/od-requests', ...guard, getMyODRequests);
router.get('/notifications', ...guard, getNotifications);

module.exports = router;
