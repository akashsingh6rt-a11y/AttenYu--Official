/**
 * seed.js — Full SRM timetable seed
 * Section: II/IV/CS-D | Dept: Computer Science & Cyber Security
 * 50 students, 8 faculty, 1 admin
 * Run: node seed.js
 */
require('dotenv').config();
const pool = require('./src/config/db');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;
const DEPT      = 'Computer Science & Cyber Security';
const SECTION   = 'D';
const CLASSROOM = 'BMS 952';

// 50 students for CS-D
// Reg nos: RA2411030020198 – RA2411030020247
const STUDENTS = [
  { name: 'Akash Singh',           reg: 'RA2411030020198' },
  { name: 'Priya Sharma',          reg: 'RA2411030020199' },
  { name: 'Rahul Verma',           reg: 'RA2411030020200' },
  { name: 'Aditya Kumar',          reg: 'RA2411030020201' },
  { name: 'Sneha Patel',           reg: 'RA2411030020202' },
  { name: 'Arjun Nair',            reg: 'RA2411030020203' },
  { name: 'Kavya Reddy',           reg: 'RA2411030020204' },
  { name: 'Rohan Gupta',           reg: 'RA2411030020205' },
  { name: 'Divya Menon',           reg: 'RA2411030020206' },
  { name: 'Karthik Rajan',         reg: 'RA2411030020207' },
  { name: 'Ananya Das',            reg: 'RA2411030020208' },
  { name: 'Vikram Singh',          reg: 'RA2411030020209' },
  { name: 'Pooja Iyer',            reg: 'RA2411030020210' },
  { name: 'Saurabh Mishra',        reg: 'RA2411030020211' },
  { name: 'Lakshmi Prasad',        reg: 'RA2411030020212' },
  { name: 'Nikhil Sharma',         reg: 'RA2411030020213' },
  { name: 'Shreya Ghosh',          reg: 'RA2411030020214' },
  { name: 'Aarav Mehta',           reg: 'RA2411030020215' },
  { name: 'Anjali Nair',           reg: 'RA2411030020216' },
  { name: 'Suresh Babu',           reg: 'RA2411030020217' },
  { name: 'Deepa Krishnan',        reg: 'RA2411030020218' },
  { name: 'Harish Chandran',       reg: 'RA2411030020219' },
  { name: 'Meera Pillai',          reg: 'RA2411030020220' },
  { name: 'Vivek Rao',             reg: 'RA2411030020221' },
  { name: 'Nandini Bose',          reg: 'RA2411030020222' },
  { name: 'Arun Murugan',          reg: 'RA2411030020223' },
  { name: 'Swathi Subramaniam',    reg: 'RA2411030020224' },
  { name: 'Rajeev Kumar',          reg: 'RA2411030020225' },
  { name: 'Sruthi Varma',          reg: 'RA2411030020226' },
  { name: 'Gopal Krishnamurthy',   reg: 'RA2411030020227' },
  { name: 'Pavithra Rajendran',    reg: 'RA2411030020228' },
  { name: 'Yash Agarwal',          reg: 'RA2411030020229' },
  { name: 'Keerthana Mohan',       reg: 'RA2411030020230' },
  { name: 'Sidharth Pillai',       reg: 'RA2411030020231' },
  { name: 'Ramya Suresh',          reg: 'RA2411030020232' },
  { name: 'Abhishek Pandey',       reg: 'RA2411030020233' },
  { name: 'Geetha Balakrishnan',   reg: 'RA2411030020234' },
  { name: 'Sachin Malhotra',       reg: 'RA2411030020235' },
  { name: 'Riya Bhat',             reg: 'RA2411030020236' },
  { name: 'Vinoth Kumar',          reg: 'RA2411030020237' },
  { name: 'Preethi Rajan',         reg: 'RA2411030020238' },
  { name: 'Dinesh Babu',           reg: 'RA2411030020239' },
  { name: 'Aiswarya Nair',         reg: 'RA2411030020240' },
  { name: 'Surya Prakash',         reg: 'RA2411030020241' },
  { name: 'Varsha Menon',          reg: 'RA2411030020242' },
  { name: 'Rajesh Kumar',          reg: 'RA2411030020243' },
  { name: 'Kritika Sharma',        reg: 'RA2411030020244' },
  { name: 'Murugan Selvam',        reg: 'RA2411030020245' },
  { name: 'Lavanya Chandran',      reg: 'RA2411030020246' },
  { name: 'Sanjay Patel',          reg: 'RA2411030020247' },
];

function emailFor(s) {
  const firstName = s.name.split(' ')[0].toLowerCase();
  return `${firstName}.${s.reg.toLowerCase()}@attenyu.edu`;
}

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Starting database seed...\n');

    const adminHash   = await bcrypt.hash('Admin@123',   SALT_ROUNDS);
    const facultyHash = await bcrypt.hash('Faculty@123', SALT_ROUNDS);
    const studentHash = await bcrypt.hash('Student@123', SALT_ROUNDS);

    // Clear existing data
    await client.query(
      'TRUNCATE notifications, od_requests, attendance, sessions, timetable, students, faculty, users RESTART IDENTITY CASCADE'
    );
    console.log('🗑️  Cleared existing data');

    // ─── USERS ───────────────────────────────────────────────────────────────
    // user_id 1        = admin
    // user_id 2–9      = 8 faculty
    // user_id 10–59    = 50 students
    const facultyRows = [
      `('Dr. Rajan Kumar',           'admin@attenyu.edu',           $1, 'admin')`,
      `('Mrs. S. Padmapriyas',       'padmapriyas@attenyu.edu',     $2, 'faculty')`,
      `('Dr. W. Ancy Breen',         'ancy.breen@attenyu.edu',      $2, 'faculty')`,
      `('Dr. Snedy D Dunston',       'snedy.dunston@attenyu.edu',   $2, 'faculty')`,
      `('Mrs. S. Lakshmi',           's.lakshmi@attenyu.edu',       $2, 'faculty')`,
      `('Dr. Shanthi Vasu',          'shanthi.vasu@attenyu.edu',    $2, 'faculty')`,
      `('Jesu Rathinam',             'jesu.rathinam@attenyu.edu',   $2, 'faculty')`,
      `('Sylviya',                   'sylviya@attenyu.edu',         $2, 'faculty')`,
      `('Dr. P. Loganathan',         'p.loganathan@attenyu.edu',    $2, 'faculty')`,
    ];

    const studentRows = STUDENTS.map(s =>
      `('${s.name}', '${emailFor(s)}', $3, 'student')`
    );

    await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES\n` +
      [...facultyRows, ...studentRows].join(',\n'),
      [adminHash, facultyHash, studentHash]
    );
    console.log(`✅ Users inserted (1 admin, 8 faculty, ${STUDENTS.length} students)`);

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
    // Students start at user_id 10
    const studentProfileRows = STUDENTS.map((s, i) =>
      `(${10 + i}, '${s.reg}', '${DEPT}', '${SECTION}')`
    );
    await client.query(
      `INSERT INTO students (user_id, reg_no, department, section) VALUES\n` +
      studentProfileRows.join(',\n')
    );
    console.log(`✅ Student profiles inserted (${STUDENTS.length} students, CS-D)`);

    // ─── TIMETABLE ───────────────────────────────────────────────────────────
    // faculty_id in the faculty table:
    //  1 = Padmapriyas (PQT)   2 = Ancy Breen (DAA)   3 = Snedy (DBMS)
    //  4 = Lakshmi (AI)        5 = Shanthi (CNS)       6 = Jesu (SE)
    //  7 = Sylviya (CCTS)      8 = Loganathan (DTM)

    await client.query(`
      INSERT INTO timetable (subject, faculty_id, classroom, day, time_slot, section, department) VALUES

      -- MONDAY
      ('Critical & Creative Thinking Skills (21PDM202E)', 7, $1, 'Monday',    '08:00-08:50', $2, $3),
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Monday',    '09:50-10:40', $2, $3),
      ('Artificial Intelligence (21CSC206T)',              4, $1, 'Monday',    '10:40-11:30', $2, $3),
      ('Database Management Systems (21CSC205P)',          3, $1, 'Monday',    '13:10-14:00', $2, $3),
      ('Design & Analysis of Algorithms (21CSC204J)',      2, $1, 'Monday',    '14:00-14:50', $2, $3),

      -- TUESDAY
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Tuesday',   '08:00-08:50', $2, $3),
      ('Cryptography & Network Security (21CSE281T)',      5, $1, 'Tuesday',   '08:50-09:40', $2, $3),
      ('Design & Analysis of Algorithms (21CSC204J)',      2, $1, 'Tuesday',   '09:50-10:40', $2, $3),
      ('Artificial Intelligence (21CSC206T)',              4, $1, 'Tuesday',   '10:40-11:30', $2, $3),
      ('Design & Analysis of Algorithms Lab (21CSC204J)', 2, $1, 'Tuesday',   '13:10-14:00', $2, $3),
      ('Social Engineering (21PDH201T)',                   6, $1, 'Tuesday',   '14:00-14:50', $2, $3),
      ('Social Engineering (21PDH201T)',                   6, $1, 'Tuesday',   '14:50-15:40', $2, $3),
      ('Extra Class',                                      6, $1, 'Tuesday',   '15:40-16:00', $2, $3),

      -- WEDNESDAY
      ('Design Thinking Methodology (21DCS201P)',          8, 'B-III 101', 'Wednesday', '08:50-09:40', $2, $3),
      ('Design Thinking Methodology (21DCS201P)',          8, 'B-III 101', 'Wednesday', '09:50-10:40', $2, $3),
      ('Design Thinking Methodology (21DCS201P)',          8, 'B-III 101', 'Wednesday', '10:40-11:30', $2, $3),

      -- THURSDAY
      ('Database Management Systems (21CSC205P)',          3, $1, 'Thursday',  '09:50-10:40', $2, $3),
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Thursday',  '10:40-11:30', $2, $3),
      ('Design & Analysis of Algorithms (21CSC204J)',      2, $1, 'Thursday',  '13:10-14:00', $2, $3),
      ('Cryptography & Network Security (21CSE281T)',      5, $1, 'Thursday',  '14:00-14:50', $2, $3),

      -- FRIDAY
      ('Database Management Systems (21CSC205P)',          3, $1, 'Friday',    '08:00-08:50', $2, $3),
      ('Probability & Queuing Theory (21MAB204T)',         1, $1, 'Friday',    '08:50-09:40', $2, $3),
      ('Artificial Intelligence (21CSC206T)',              4, $1, 'Friday',    '09:50-10:40', $2, $3),
      ('Cryptography & Network Security (21CSE281T)',      5, $1, 'Friday',    '10:40-11:30', $2, $3)
    `, [CLASSROOM, SECTION, DEPT]);
    console.log('✅ SRM Timetable inserted (22 slots, Mon–Fri)');

    // ─── SAMPLE PAST SESSIONS (for charts) ───────────────────────────────────
    await client.query(`
      INSERT INTO sessions (faculty_id, subject, classroom, section, department, start_time, end_time, status)
      VALUES
      (1, 'Probability & Queuing Theory (21MAB204T)',         $1, $2, $3, NOW()-INTERVAL '5 days', NOW()-INTERVAL '5 days'+INTERVAL '50 min', 'closed'),
      (2, 'Design & Analysis of Algorithms (21CSC204J)',      $1, $2, $3, NOW()-INTERVAL '4 days', NOW()-INTERVAL '4 days'+INTERVAL '50 min', 'closed'),
      (3, 'Database Management Systems (21CSC205P)',          $1, $2, $3, NOW()-INTERVAL '3 days', NOW()-INTERVAL '3 days'+INTERVAL '50 min', 'closed'),
      (4, 'Artificial Intelligence (21CSC206T)',              $1, $2, $3, NOW()-INTERVAL '2 days', NOW()-INTERVAL '2 days'+INTERVAL '50 min', 'closed'),
      (5, 'Cryptography & Network Security (21CSE281T)',      $1, $2, $3, NOW()-INTERVAL '1 day',  NOW()-INTERVAL '1 day' +INTERVAL '50 min', 'closed')
    `, [CLASSROOM, SECTION, DEPT]);
    console.log('✅ Sample sessions inserted (5 past sessions)');

    // ─── SAMPLE ATTENDANCE (random mix for all 50 students × 5 sessions) ────
    // Generate realistic attendance: ~80% present rate
    const attendanceRows = [];
    for (let sessionId = 1; sessionId <= 5; sessionId++) {
      for (let studentId = 1; studentId <= STUDENTS.length; studentId++) {
        const present = Math.random() < 0.80; // 80% attendance rate
        const daysAgo = 6 - sessionId;
        attendanceRows.push(
          present
            ? `(${studentId}, ${sessionId}, 'present', NOW()-INTERVAL '${daysAgo} days')`
            : `(${studentId}, ${sessionId}, 'absent', NULL)`
        );
      }
    }
    // Ensure the first 3 original students have known data for demo
    // Override first 3 students with deterministic values
    const deterministicOverrides = [
      // Session 1: all present
      `(1,1,'present',NOW()-INTERVAL '5 days')`, `(2,1,'present',NOW()-INTERVAL '5 days')`, `(3,1,'present',NOW()-INTERVAL '5 days')`,
      // Session 2: Priya absent
      `(1,2,'present',NOW()-INTERVAL '4 days')`, `(2,2,'absent',NULL)`, `(3,2,'present',NOW()-INTERVAL '4 days')`,
      // Session 3: Rahul absent
      `(1,3,'present',NOW()-INTERVAL '3 days')`, `(2,3,'present',NOW()-INTERVAL '3 days')`, `(3,3,'absent',NULL)`,
      // Session 4: Akash absent
      `(1,4,'absent',NULL)`, `(2,4,'present',NOW()-INTERVAL '2 days')`, `(3,4,'present',NOW()-INTERVAL '2 days')`,
      // Session 5: all present
      `(1,5,'present',NOW()-INTERVAL '1 day')`, `(2,5,'present',NOW()-INTERVAL '1 day')`, `(3,5,'present',NOW()-INTERVAL '1 day')`,
    ];

    // Filter out student IDs 1-3 from random rows (avoid ON CONFLICT issues)
    const filteredRandom = attendanceRows.filter(r => {
      const studentId = parseInt(r.split(',')[0].replace('(', ''));
      return studentId > 3;
    });

    await client.query(
      `INSERT INTO attendance (student_id, session_id, status, confirmed_at) VALUES\n` +
      [...deterministicOverrides, ...filteredRandom].join(',\n') +
      `\nON CONFLICT DO NOTHING`
    );
    console.log(`✅ Sample attendance inserted (${STUDENTS.length} students × 5 sessions)`);

    // ─── WELCOME NOTIFICATIONS ────────────────────────────────────────────────
    const notifRows = STUDENTS.map((s, i) => {
      const uid = 10 + i;
      const firstName = s.name.split(' ')[0];
      return `(${uid}, 'Welcome to Attenyu, ${firstName}! CS-D Section timetable is now live.', 'info')`;
    });
    await client.query(
      `INSERT INTO notifications (user_id, message, type) VALUES\n` +
      notifRows.join(',\n')
    );
    console.log(`✅ Welcome notifications sent to all ${STUDENTS.length} students\n`);

    // ─── SUMMARY ─────────────────────────────────────────────────────────────
    console.log('🎉 Database seeded successfully!');
    console.log('\n📋 Quick Login Reference:');
    console.log('─────────────────────────────────────────────────────────────');
    console.log('  Admin    : admin@attenyu.edu                   / Admin@123');
    console.log('  Faculty  : padmapriyas@attenyu.edu             / Faculty@123  (PQT)');
    console.log('  Faculty  : ancy.breen@attenyu.edu              / Faculty@123  (DAA)');
    console.log('  Faculty  : snedy.dunston@attenyu.edu           / Faculty@123  (DBMS)');
    console.log('  Faculty  : s.lakshmi@attenyu.edu               / Faculty@123  (AI)');
    console.log('  Faculty  : shanthi.vasu@attenyu.edu            / Faculty@123  (CNS)');
    console.log('  Faculty  : jesu.rathinam@attenyu.edu           / Faculty@123  (SE)');
    console.log('  Faculty  : sylviya@attenyu.edu                 / Faculty@123  (CCTS)');
    console.log('  Faculty  : p.loganathan@attenyu.edu            / Faculty@123  (DTM)');
    console.log('  ─── First 3 students (demo) ───');
    console.log('  Student  : akash.ra2411030020198@attenyu.edu   / Student@123');
    console.log('  Student  : priya.ra2411030020199@attenyu.edu   / Student@123');
    console.log('  Student  : rahul.ra2411030020200@attenyu.edu   / Student@123');
    console.log(`  ... and ${STUDENTS.length - 3} more students (RA2411030020201–RA2411030020247)`);
    console.log('  All students: <firstname>.<regno>@attenyu.edu  / Student@123');
    console.log('─────────────────────────────────────────────────────────────\n');

  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
