-- ============================================================
-- Attenyu TriProof Attendance System - PostgreSQL Schema
-- ============================================================

-- Drop tables if they exist (for clean re-run)
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS od_requests CASCADE;
DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS timetable CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS faculty CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================
-- USERS (base table for all roles)
-- ============================================================
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'faculty', 'student')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- STUDENTS
-- ============================================================
CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reg_no VARCHAR(20) UNIQUE NOT NULL,
  department VARCHAR(50) NOT NULL,
  section VARCHAR(10) NOT NULL
);

-- ============================================================
-- FACULTY
-- ============================================================
CREATE TABLE faculty (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department VARCHAR(50) NOT NULL,
  subject_specialization VARCHAR(100)
);

-- ============================================================
-- TIMETABLE
-- ============================================================
CREATE TABLE timetable (
  id SERIAL PRIMARY KEY,
  subject VARCHAR(100) NOT NULL,
  faculty_id INTEGER NOT NULL REFERENCES faculty(id) ON DELETE CASCADE,
  classroom VARCHAR(30) NOT NULL,
  day VARCHAR(15) NOT NULL CHECK (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
  time_slot VARCHAR(30) NOT NULL,
  section VARCHAR(10) NOT NULL,
  department VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- SESSIONS (live class sessions started by faculty)
-- ============================================================
CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  timetable_id INTEGER REFERENCES timetable(id),
  faculty_id INTEGER NOT NULL REFERENCES faculty(id),
  subject VARCHAR(100) NOT NULL,
  classroom VARCHAR(30) NOT NULL,
  section VARCHAR(10) NOT NULL,
  department VARCHAR(50) NOT NULL,
  start_time TIMESTAMP DEFAULT NOW(),
  end_time TIMESTAMP,
  attendance_window_start TIMESTAMP,
  attendance_window_end TIMESTAMP,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','attendance_open','closed')),
  duration_minutes INTEGER DEFAULT 7
);

-- ============================================================
-- ATTENDANCE
-- ============================================================
CREATE TABLE attendance (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'absent' CHECK (status IN ('present','absent','late','od')),
  confirmed_at TIMESTAMP,
  override_reason TEXT,
  UNIQUE(student_id, session_id)
);

-- ============================================================
-- OD REQUESTS
-- ============================================================
CREATE TABLE od_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  file_url VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reviewed_by INTEGER REFERENCES users(id),
  review_note TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  type VARCHAR(30) DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_session ON attendance(session_id);
CREATE INDEX idx_sessions_faculty ON sessions(faculty_id);
CREATE INDEX idx_timetable_section ON timetable(section, department);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_od_requests_student ON od_requests(student_id);
