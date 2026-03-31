/**
 * seed.js - Populates the database with sample data using real bcrypt hashes
 * Run: node seed.js
 */
require('dotenv').config();
const pool = require('./src/config/db');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Starting database seed...\n');

    // Hash passwords
    const adminHash = await bcrypt.hash('Admin@123', SALT_ROUNDS);
    const facultyHash = await bcrypt.hash('Faculty@123', SALT_ROUNDS);
    const studentHash = await bcrypt.hash('Student@123', SALT_ROUNDS);

    // Clear existing data
    await client.query('TRUNCATE notifications, od_requests, attendance, sessions, timetable, students, faculty, users RESTART IDENTITY CASCADE');
    console.log('🗑️  Cleared existing data');

    // Insert users
    await client.query(`
      INSERT INTO users (name, email, password_hash, role) VALUES
      ('Dr. Rajan Kumar', 'admin@attenyu.edu', $1, 'admin'),
      ('Prof. Amit Sharma', 'prof.sharma@attenyu.edu', $2, 'faculty'),
      ('Prof. Priya Nair', 'prof.priya@attenyu.edu', $2, 'faculty'),
      ('Rahul Verma', 'rahul.21cs001@attenyu.edu', $3, 'student'),
      ('Priya Singh', 'priya.21cs002@attenyu.edu', $3, 'student'),
      ('Ananya Krishnan', 'ananya.21ec001@attenyu.edu', $3, 'student'),
      ('Kiran Raj', 'kiran.21cs003@attenyu.edu', $3, 'student'),
      ('Divya Menon', 'divya.21ec002@attenyu.edu', $3, 'student')
    `, [adminHash, facultyHash, studentHash]);
    console.log('✅ Users inserted');

    // Faculty profiles
    await client.query(`
      INSERT INTO faculty (user_id, department, subject_specialization) VALUES
      (2, 'Computer Science', 'Data Structures & Algorithms'),
      (3, 'Electronics', 'Digital Signal Processing')
    `);
    console.log('✅ Faculty profiles inserted');

    // Student profiles
    await client.query(`
      INSERT INTO students (user_id, reg_no, department, section) VALUES
      (4, '21CS001', 'Computer Science', 'A'),
      (5, '21CS002', 'Computer Science', 'A'),
      (6, '21EC001', 'Electronics', 'B'),
      (7, '21CS003', 'Computer Science', 'A'),
      (8, '21EC002', 'Electronics', 'B')
    `);
    console.log('✅ Student profiles inserted');

    // Timetable
    await client.query(`
      INSERT INTO timetable (subject, faculty_id, classroom, day, time_slot, section, department) VALUES
      ('Data Structures', 1, 'CS-101', 'Monday', '09:00-10:00', 'A', 'Computer Science'),
      ('Algorithms', 1, 'CS-101', 'Tuesday', '10:00-11:00', 'A', 'Computer Science'),
      ('Operating Systems', 1, 'CS-102', 'Wednesday', '11:00-12:00', 'A', 'Computer Science'),
      ('Database Management', 1, 'CS-101', 'Thursday', '09:00-10:00', 'A', 'Computer Science'),
      ('Computer Networks', 1, 'CS-103', 'Friday', '14:00-15:00', 'A', 'Computer Science'),
      ('Digital Electronics', 2, 'EC-201', 'Monday', '09:00-10:00', 'B', 'Electronics'),
      ('Signal Processing', 2, 'EC-201', 'Thursday', '14:00-15:00', 'B', 'Electronics'),
      ('Microprocessors', 2, 'EC-202', 'Wednesday', '10:00-11:00', 'B', 'Electronics')
    `);
    console.log('✅ Timetable inserted');

    // Sample closed session + attendance records
    await client.query(`
      INSERT INTO sessions (faculty_id, subject, classroom, section, department, start_time, end_time, status)
      VALUES
      (1, 'Data Structures', 'CS-101', 'A', 'Computer Science', NOW()-INTERVAL '2 days', NOW()-INTERVAL '2 days'+INTERVAL '1 hour', 'closed'),
      (1, 'Algorithms', 'CS-101', 'A', 'Computer Science', NOW()-INTERVAL '1 day', NOW()-INTERVAL '1 day'+INTERVAL '1 hour', 'closed')
    `);

    // Session 1 & 2 are CS section A — only students 1 (Rahul), 2 (Priya), 4 (Kiran) belong here
    await client.query(`
      INSERT INTO attendance (student_id, session_id, status, confirmed_at) VALUES
      (1, 1, 'present', NOW()-INTERVAL '2 days'),
      (2, 1, 'present', NOW()-INTERVAL '2 days'),
      (4, 1, 'present', NOW()-INTERVAL '2 days'),
      (1, 2, 'absent', NULL),
      (2, 2, 'present', NOW()-INTERVAL '1 day'),
      (4, 2, 'absent', NULL)
    `);
    console.log('✅ Sample sessions & attendance inserted');

    // Sample notifications
    await client.query(`
      INSERT INTO notifications (user_id, message, type) VALUES
      (4, 'Welcome to Attenyu! Your account has been created.', 'info'),
      (5, 'Welcome to Attenyu! Your account has been created.', 'info'),
      (6, 'Welcome to Attenyu! Your account has been created.', 'info')
    `);
    console.log('✅ Notifications inserted');

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📋 Sample Login Credentials:');
    console.log('   Admin:   admin@attenyu.edu       / Admin@123');
    console.log('   Faculty: prof.sharma@attenyu.edu / Faculty@123');
    console.log('   Faculty: prof.priya@attenyu.edu  / Faculty@123');
    console.log('   Student: rahul.21cs001@attenyu.edu / Student@123');
    console.log('   Student: priya.21cs002@attenyu.edu / Student@123');
    console.log('   Student: ananya.21ec001@attenyu.edu / Student@123\n');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
