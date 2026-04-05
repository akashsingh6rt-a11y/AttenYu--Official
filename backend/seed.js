/**
 * seed.js — Full SRM timetable seed
 * Section: II/IV/CS-D | Dept: Computer Science & Cyber Security
 * Run: node seed.js
 */
require('dotenv').config();
const pool = require('./src/config/db');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;
const DEPT = 'Computer Science & Cyber Security';
const SECTION = 'D';
const CLASSROOM = 'BMS 952';

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Starting database seed...\n');

    // Hash passwords
    const adminHash    = await bcrypt.hash('Admin@123',   SALT_ROUNDS);
    const facultyHash  = await bcrypt.hash('Faculty@123', SALT_ROUNDS);
    const studentHash  = await bcrypt.hash('Student@123', SALT_ROUNDS);

    // Clear existing data
    await client.query(
      'TRUNCATE notifications, od_requests, attendance, sessions, timetable, students, faculty, users RESTART IDENTITY CASCADE'
    );
    console.log('🗑️  Cleared existing data');

    // ─── USERS ───────────────────────────────────────────────────────────────
    // 1  = admin
    // 2–9 = faculty (8 teachers)
    // 10–12 = students (3)
    await client.query(`
      INSERT INTO users (name, email, password_hash, role) VALUES
      ('Dr. Rajan Kumar',              'admin@attenyu.edu',            $1, 'admin'),
      ('Mrs. S. Padmapriyas',          'padmapriyas@attenyu.edu',      $2, 'faculty'),
      ('Dr. W. Ancy Breen',            'ancy.breen@attenyu.edu',       $2, 'faculty'),
      ('Dr. Snedy D Dunston',          'snedy.dunston@attenyu.edu',    $2, 'faculty'),
      ('Mrs. S. Lakshmi',              's.lakshmi@attenyu.edu',        $2, 'faculty'),
      ('Dr. Shanthi Vasu',             'shanthi.vasu@attenyu.edu',     $2, 'faculty'),
      ('Jesu Rathinam',                'jesu.rathinam@attenyu.edu',    $2, 'faculty'),
      ('Sylviya',                      'sylviya@attenyu.edu',          $2, 'faculty'),
      ('Dr. P. Loganathan',            'p.loganathan@attenyu.edu',     $2, 'faculty'),
      ('Akash Singh',                  'akash.ra2411030020198@attenyu.edu',  $3, 'student'),
      ('Priya Sharma',                 'priya.ra2411030020199@attenyu.edu',  $3, 'student'),
      ('Rahul Verma',                  'rahul.ra2411030020200@attenyu.edu',  $3, 'student')
    `, [adminHash, facultyHash, studentHash]);
    console.log('✅ Users inserted (1 admin, 8 faculty, 3 students)');

    // ─── FACULTY PROFILES ────────────────────────────────────────────────────
    await client.query(`
      INSERT INTO faculty (user_id, department, subject_specialization) VALUES
      (2,  $1, 'Probability and Queuing Theory'),
      (3,  $1, 'Design and Analysis of Algorithms'),
      (4,  $1, 'Database Management Systems'),
      (5,  $1, 'Artificial Intelligence'),
      (6,  $1, 'Cryptography and Network Security'),
      (7,  'CDC', 'Social Engineering'),
      (8,  'CDC', 'Critical and Creative Thinking Skills'),
      (9,  'Mechanical Engineering', 'Design Thinking Methodology')
    `, [DEPT]);
    console.log('✅ Faculty profiles inserted');

    // ─── STUDENT PROFILES ────────────────────────────────────────────────────
    await client.query(`
      INSERT INTO students (user_id, reg_no, department, section) VALUES
      (10, 'RA2411030020198', $1, $2),
      (11, 'RA2411030020199', $1, $2),
      (12, 'RA2411030020200', $1, $2)
    `, [DEPT, SECTION]);
    console.log('✅ Student profiles inserted');

    // ─── TIMETABLE ───────────────────────────────────────────────────────────
    // faculty_id mapping (in faculty table):
    //  1 = Padmapriyas (PQT)
    //  2 = Ancy Breen  (DAA)
    //  3 = Snedy       (DBMS)
    //  4 = Lakshmi     (AI)
    //  5 = Shanthi     (CNS)
    //  6 = Jesu        (SE)
    //  7 = Sylviya     (CCTS)
    //  8 = Loganathan  (DTM)

    await client.query(`
      INSERT INTO timetable (subject, faculty_id, classroom, day, time_slot, section, department) VALUES

      -- MONDAY
      ('Critical & Creative Thinking Skills (21PDM202E)', 7, $1, 'Monday', '08:00-08:50', $2, $3),
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Monday', '09:50-10:40', $2, $3),
      ('Artificial Intelligence (21CSC206T)',              4, $1, 'Monday', '10:40-11:30', $2, $3),
      ('Database Management Systems (21CSC205P)',          3, $1, 'Monday', '13:10-14:00', $2, $3),
      ('Design & Analysis of Algorithms (21CSC204J)',      2, $1, 'Monday', '14:00-14:50', $2, $3),

      -- TUESDAY
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Tuesday', '08:00-08:50', $2, $3),
      ('Cryptography & Network Security (21CSE281T)',      5, $1, 'Tuesday', '08:50-09:40', $2, $3),
      ('Design & Analysis of Algorithms (21CSC204J)',      2, $1, 'Tuesday', '09:50-10:40', $2, $3),
      ('Artificial Intelligence (21CSC206T)',              4, $1, 'Tuesday', '10:40-11:30', $2, $3),
      ('Design & Analysis of Algorithms Lab (21CSC204J)', 2, $1, 'Tuesday', '13:10-14:00', $2, $3),
      ('Social Engineering (21PDH201T)',                   6, $1, 'Tuesday', '14:00-14:50', $2, $3),

      -- WEDNESDAY
      ('Design Thinking Methodology (21DCS201P)',          8, 'B-III 101', 'Wednesday', '08:50-09:40', $2, $3),
      ('Design & Analysis of Algorithms (21CSC204J)',      2, $1,          'Wednesday', '09:50-10:40', $2, $3),
      ('Design Thinking Methodology (21DCS201P)',          8, 'B-III 101', 'Wednesday', '10:40-11:30', $2, $3),

      -- THURSDAY
      ('Database Management Systems (21CSC205P)',          3, $1, 'Thursday', '09:50-10:40', $2, $3),
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Thursday', '10:40-11:30', $2, $3),
      ('Design & Analysis of Algorithms (21CSC204J)',      2, $1, 'Thursday', '13:10-14:00', $2, $3),
      ('Cryptography & Network Security (21CSE281T)',      5, $1, 'Thursday', '14:00-14:50', $2, $3),

      -- FRIDAY
      ('Database Management Systems (21CSC205P)',          3, $1, 'Friday', '08:00-08:50', $2, $3),
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Friday', '08:50-09:40', $2, $3),
      ('Artificial Intelligence (21CSC206T)',              4, $1, 'Friday', '09:50-10:40', $2, $3),
      ('Cryptography & Network Security (21CSE281T)',      5, $1, 'Friday', '10:40-11:30', $2, $3)
    `, [CLASSROOM, SECTION, DEPT]);
    console.log('✅ SRM Timetable inserted (22 slots, Mon-Fri)');

    // ─── SAMPLE PAST SESSIONS & ATTENDANCE (for charts to show data) ─────────
    await client.query(`
      INSERT INTO sessions (faculty_id, subject, classroom, section, department, start_time, end_time, status)
      VALUES
      (1, 'Probability & Queuing Theory (21MAB204T)', $1, $2, $3, NOW()-INTERVAL '5 days', NOW()-INTERVAL '5 days'+INTERVAL '50 min', 'closed'),
      (2, 'Design & Analysis of Algorithms (21CSC204J)', $1, $2, $3, NOW()-INTERVAL '4 days', NOW()-INTERVAL '4 days'+INTERVAL '50 min', 'closed'),
      (3, 'Database Management Systems (21CSC205P)', $1, $2, $3, NOW()-INTERVAL '3 days', NOW()-INTERVAL '3 days'+INTERVAL '50 min', 'closed'),
      (4, 'Artificial Intelligence (21CSC206T)', $1, $2, $3, NOW()-INTERVAL '2 days', NOW()-INTERVAL '2 days'+INTERVAL '50 min', 'closed'),
      (5, 'Cryptography & Network Security (21CSE281T)', $1, $2, $3, NOW()-INTERVAL '1 day', NOW()-INTERVAL '1 day'+INTERVAL '50 min', 'closed')
    `, [CLASSROOM, SECTION, DEPT]);
    console.log('✅ Sample sessions inserted');

    // Pre-populate all 5 sessions × 3 students = 15 attendance rows
    await client.query(`
      INSERT INTO attendance (student_id, session_id, status, confirmed_at) VALUES
      -- Session 1
      (1, 1, 'present', NOW()-INTERVAL '5 days'),
      (2, 1, 'present', NOW()-INTERVAL '5 days'),
      (3, 1, 'present', NOW()-INTERVAL '5 days'),
      -- Session 2
      (1, 2, 'present', NOW()-INTERVAL '4 days'),
      (2, 2, 'absent',  NULL),
      (3, 2, 'present', NOW()-INTERVAL '4 days'),
      -- Session 3
      (1, 3, 'present', NOW()-INTERVAL '3 days'),
      (2, 3, 'present', NOW()-INTERVAL '3 days'),
      (3, 3, 'absent',  NULL),
      -- Session 4
      (1, 4, 'absent',  NULL),
      (2, 4, 'present', NOW()-INTERVAL '2 days'),
      (3, 4, 'present', NOW()-INTERVAL '2 days'),
      -- Session 5
      (1, 5, 'present', NOW()-INTERVAL '1 day'),
      (2, 5, 'present', NOW()-INTERVAL '1 day'),
      (3, 5, 'present', NOW()-INTERVAL '1 day')
    `);
    console.log('✅ Sample attendance inserted');

    // Notifications
    await client.query(`
      INSERT INTO notifications (user_id, message, type) VALUES
      (10, 'Welcome to Attenyu, Akash! Section D timetable is now live.', 'info'),
      (11, 'Welcome to Attenyu, Priya! Section D timetable is now live.', 'info'),
      (12, 'Welcome to Attenyu, Rahul! Section D timetable is now live.', 'info')
    `);
    console.log('✅ Welcome notifications inserted\n');

    console.log('🎉 Database seeded successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('─────────────────────────────────────────────────────');
    console.log('  Admin    : admin@attenyu.edu                / Admin@123');
    console.log('  Faculty  : padmapriyas@attenyu.edu          / Faculty@123  (PQT)');
    console.log('  Faculty  : ancy.breen@attenyu.edu           / Faculty@123  (DAA)');
    console.log('  Faculty  : snedy.dunston@attenyu.edu        / Faculty@123  (DBMS)');
    console.log('  Faculty  : s.lakshmi@attenyu.edu            / Faculty@123  (AI)');
    console.log('  Faculty  : shanthi.vasu@attenyu.edu         / Faculty@123  (CNS)');
    console.log('  Faculty  : jesu.rathinam@attenyu.edu        / Faculty@123  (SE)');
    console.log('  Faculty  : sylviya@attenyu.edu              / Faculty@123  (CCTS)');
    console.log('  Faculty  : p.loganathan@attenyu.edu         / Faculty@123  (DTM)');
    console.log('  Student  : akash.ra2411030020198@attenyu.edu / Student@123  (RA2411030020198)');
    console.log('  Student  : priya.ra2411030020199@attenyu.edu / Student@123  (RA2411030020199)');
    console.log('  Student  : rahul.ra2411030020200@attenyu.edu / Student@123  (RA2411030020200)');
    console.log('─────────────────────────────────────────────────────\n');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
