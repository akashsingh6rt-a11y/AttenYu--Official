const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getStudents, addStudent, updateStudent, deleteStudent,
  getFaculty, addFaculty, deleteFaculty,
  getTimetable, createTimetable, deleteTimetable,
  updateTimetableVenue, getAvailableClassrooms, getClassDetail,
  getODRequests, reviewODRequest,
  getAnalytics,
} = require('../controllers/adminController');

const guard = [authenticate, authorize('admin')];

// Students
router.get('/students', ...guard, getStudents);
router.post('/students', ...guard, addStudent);
router.put('/students/:id', ...guard, updateStudent);
router.delete('/students/:id', ...guard, deleteStudent);

// Faculty
router.get('/faculty', ...guard, getFaculty);
router.post('/faculty', ...guard, addFaculty);
router.delete('/faculty/:id', ...guard, deleteFaculty);

// Timetable
router.get('/timetable', ...guard, getTimetable);
router.post('/timetable', ...guard, createTimetable);
router.delete('/timetable/:id', ...guard, deleteTimetable);
router.patch('/timetable/:id/venue', ...guard, updateTimetableVenue);
router.get('/classrooms', ...guard, getAvailableClassrooms);
router.get('/class-detail', ...guard, getClassDetail);

// OD
router.get('/od-requests', ...guard, getODRequests);
router.put('/od-requests/:id', ...guard, reviewODRequest);

// Analytics
router.get('/analytics', ...guard, getAnalytics);

module.exports = router;

