-- ============================================================
-- Attenyu - Seed Data (Sample Users, Timetable, Attendance)
-- Run AFTER schema.sql
-- ============================================================

-- Passwords are all hashed versions of:
--   Admin:   Admin@123
--   Faculty: Faculty@123
--   Student: Student@123
-- (bcrypt with salt rounds = 10)

-- ============================================================
-- USERS
-- ============================================================
INSERT INTO users (name, email, password_hash, role) VALUES
-- Admin
('Dr. Rajan Kumar', 'admin@attenyu.edu', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin'),
-- Faculty
('Prof. Amit Sharma', 'prof.sharma@attenyu.edu', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'faculty'),
('Prof. Priya Nair', 'prof.priya@attenyu.edu', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'faculty'),
-- Students
('Rahul Verma', 'rahul.21cs001@attenyu.edu', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student'),
('Priya Singh', 'priya.21cs002@attenyu.edu', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student'),
('Ananya Krishnan', 'ananya.21ec001@attenyu.edu', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student');

-- ============================================================
-- FACULTY PROFILES
-- ============================================================
INSERT INTO faculty (user_id, department, subject_specialization) VALUES
(2, 'Computer Science', 'Data Structures & Algorithms'),
(3, 'Electronics', 'Digital Signal Processing');

-- ============================================================
-- STUDENT PROFILES
-- ============================================================
INSERT INTO students (user_id, reg_no, department, section) VALUES
(4, '21CS001', 'Computer Science', 'A'),
(5, '21CS002', 'Computer Science', 'A'),
(6, '21EC001', 'Electronics', 'B');

-- ============================================================
-- TIMETABLE
-- ============================================================
INSERT INTO timetable (subject, faculty_id, classroom, day, time_slot, section, department) VALUES
('Data Structures', 1, 'CS-101', 'Monday', '09:00-10:00', 'A', 'Computer Science'),
('Algorithms', 1, 'CS-101', 'Tuesday', '10:00-11:00', 'A', 'Computer Science'),
('Operating Systems', 1, 'CS-102', 'Wednesday', '11:00-12:00', 'A', 'Computer Science'),
('Digital Electronics', 2, 'EC-201', 'Monday', '09:00-10:00', 'B', 'Electronics'),
('Signal Processing', 2, 'EC-201', 'Thursday', '14:00-15:00', 'B', 'Electronics');
