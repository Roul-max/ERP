import dotenv from 'dotenv';
dotenv.config();

import pool from './config/db';
import bcrypt from 'bcryptjs';

const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
const daysFromNow = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const monthStart = (offset: number) => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); d.setMonth(d.getMonth() + offset); return d; };
const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const txId = () => `TXN-${Math.random().toString(16).slice(2,10).toUpperCase()}`;

const FIRST = ['Aarav','Aditi','Aditya','Akash','Ananya','Anjali','Arjun','Deepika','Divya','Gaurav',
  'Ishaan','Isha','Karan','Kavya','Manish','Meera','Neha','Nikhil','Pooja','Priya',
  'Rahul','Riya','Rohit','Rohan','Sakshi','Siddharth','Simran','Sneha','Tanvi','Vikram'];
const LAST = ['Agarwal','Bose','Chatterjee','Desai','Gupta','Iyer','Joshi','Kapoor','Kumar','Malhotra',
  'Mehta','Nair','Patel','Rao','Reddy','Shah','Sharma','Singh','Verma','Yadav'];
const CITIES = ['Mumbai, MH','Delhi, DL','Bangalore, KA','Hyderabad, TS','Chennai, TN',
  'Pune, MH','Kolkata, WB','Ahmedabad, GJ','Jaipur, RJ','Lucknow, UP'];

const fullName = (i: number) => `${FIRST[i % FIRST.length]} ${LAST[Math.floor(i / FIRST.length) % LAST.length]}`;

async function main() {
  console.log('Connecting...');
  const c = await pool.connect(); c.release();
  console.log('Connected. Truncating tables...');

  // Wipe everything in dependency order so the seed is always idempotent
  await pool.query(`
    TRUNCATE TABLE
      notifications, notification_broadcasts,
      attendance_records, attendance_sessions,
      results, fees, exams,
      timetable, documents, hostel_rooms, books,
      batches, institution_settings,
      enrollments, staff, students, courses, users
    RESTART IDENTITY CASCADE
  `);
  console.log('Tables cleared. Seeding...');

  // ── Admin ──
  const adminHash = await bcrypt.hash('admin123', 10);
  const { rows: [adminRow] } = await pool.query(
    `INSERT INTO users (name, email, password, role, is_active)
     VALUES ($1,$2,$3,'admin',TRUE) RETURNING id`,
    ['Rajesh Khanna', 'admin@university.com', adminHash]
  );
  const adminId: string = adminRow.id;

  // ── Faculty ──
  const facultyList = [
    { email:'ananya.sharma@university.com', name:'Dr. Ananya Sharma',  dept:'Computer Science',        desig:'Associate Professor', salary:1400000 },
    { email:'raghav.menon@university.com',  name:'Prof. Raghav Menon', dept:'Electrical Engineering',  desig:'Assistant Professor', salary:1200000 },
    { email:'sana.khan@university.com',     name:'Dr. Sana Khan',      dept:'Business Administration', desig:'Associate Professor', salary:1100000 },
    { email:'aditya.joshi@university.com',  name:'Prof. Aditya Joshi', dept:'Mechanical Engineering',  desig:'Senior Lecturer',     salary:1050000 },
    { email:'priya.iyer@university.com',    name:'Dr. Priya Iyer',     dept:'Computer Science',        desig:'Assistant Professor', salary:980000  },
    { email:'vikram.rao@university.com',    name:'Prof. Vikram Rao',   dept:'Electrical Engineering',  desig:'Professor',           salary:1600000 },
  ];

  const facultyIds: string[] = [];
  const fHash = await bcrypt.hash('faculty123', 10);
  for (const f of facultyList) {
    const { rows: [ur] } = await pool.query(
      `INSERT INTO users (name, email, password, role, is_active) VALUES ($1,$2,$3,'faculty',TRUE) RETURNING id`,
      [f.name, f.email, fHash]
    );
    facultyIds.push(ur.id);
    await pool.query(
      `INSERT INTO staff (user_id, department, designation, joining_date, salary, phone)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [ur.id, f.dept, f.desig, daysAgo(rnd(300,1200)), f.salary, `+91-9${rnd(100000000,999999999)}`]
    );
  }

  // ── Courses ──
  const courseList = [
    { code:'CS101', name:'Data Structures & Algorithms', credits:4, dept:'Computer Science',        sem:3, fi:0 },
    { code:'CS102', name:'Database Systems',             credits:3, dept:'Computer Science',        sem:3, fi:0 },
    { code:'CS201', name:'Operating Systems',            credits:4, dept:'Computer Science',        sem:4, fi:4 },
    { code:'CS202', name:'Computer Networks',            credits:3, dept:'Computer Science',        sem:5, fi:4 },
    { code:'EE101', name:'Circuit Theory',               credits:4, dept:'Electrical Engineering',  sem:2, fi:1 },
    { code:'EE201', name:'Digital Electronics',          credits:4, dept:'Electrical Engineering',  sem:4, fi:1 },
    { code:'EE301', name:'Control Systems',              credits:3, dept:'Electrical Engineering',  sem:5, fi:5 },
    { code:'BA101', name:'Principles of Management',     credits:3, dept:'Business Administration', sem:2, fi:2 },
    { code:'BA201', name:'Financial Accounting',         credits:3, dept:'Business Administration', sem:3, fi:2 },
    { code:'ME101', name:'Engineering Mechanics',        credits:4, dept:'Mechanical Engineering',  sem:1, fi:3 },
    { code:'ME201', name:'Thermodynamics',               credits:4, dept:'Mechanical Engineering',  sem:3, fi:3 },
  ];

  const courseIds: Record<string, string> = {};
  for (const c of courseList) {
    const { rows: [cr] } = await pool.query(
      `INSERT INTO courses (code, name, credits, faculty_id, department, semester)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [c.code, c.name, c.credits, facultyIds[c.fi], c.dept, c.sem]
    );
    courseIds[c.code] = cr.id;
  }

  // ── Students (48 total, 4 depts × 12) ──
  const depts = [
    { code:'CS', name:'Computer Science',        courses:['CS101','CS102'] },
    { code:'EE', name:'Electrical Engineering',  courses:['EE101','EE201'] },
    { code:'BA', name:'Business Administration', courses:['BA101','BA201'] },
    { code:'ME', name:'Mechanical Engineering',  courses:['ME101','ME201'] },
  ];

  const studentIds: string[] = [];      // students.id  — for attendance / results / fees
  const studentUserIds: string[] = []; // users.id     — for notifications
  const studentDepts: string[] = [];
  let ni = 0;
  const sHash = await bcrypt.hash('student123', 10);

  for (const dept of depts) {
    for (let i = 1; i <= 12; i++) {
      const batch = i <= 6 ? '2026' : i <= 9 ? '2027' : '2028';
      const roll  = `${dept.code}-${batch}-${String(i).padStart(3,'0')}`;
      const sName = fullName(ni++);
      const email = `${roll.toLowerCase()}@university.com`;

      const { rows: [ur] } = await pool.query(
        `INSERT INTO users (name, email, password, role, is_active) VALUES ($1,$2,$3,'student',TRUE) RETURNING id`,
        [sName, email, sHash]
      );
      const { rows: [sr] } = await pool.query(
        `INSERT INTO students (user_id, roll_number, department, batch, contact_number, address)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [ur.id, roll, dept.name, batch, `+91-9${rnd(100000000,999999999)}`, pick(CITIES)]
      );
      studentIds.push(sr.id);
      studentUserIds.push(ur.id);
      studentDepts.push(dept.name);
    }
  }

  // ── Exams ──
  const examList = [
    { code:'CS101', name:'Midterm Exam',   date:daysAgo(20),     total:100 },
    { code:'CS101', name:'Final Exam',     date:daysFromNow(15), total:100 },
    { code:'CS102', name:'Quiz 1',         date:daysAgo(10),     total:25  },
    { code:'EE201', name:'Unit Test 1',    date:daysAgo(15),     total:50  },
    { code:'BA101', name:'Mid Semester',   date:daysAgo(8),      total:75  },
    { code:'ME101', name:'Practical Exam', date:daysAgo(5),      total:50  },
  ];

  const examIds: { id: string; code: string; total: number; date: Date }[] = [];
  for (const e of examList) {
    const { rows: [er] } = await pool.query(
      `INSERT INTO exams (course_id, name, date, total_marks) VALUES ($1,$2,$3,$4) RETURNING id`,
      [courseIds[e.code], e.name, e.date, e.total]
    );
    examIds.push({ id: er.id, code: e.code, total: e.total, date: e.date });
  }

  // ── Results (only past exams) ──
  for (const exam of examIds) {
    if (exam.date > new Date()) continue;
    const deptCode = exam.code.slice(0,2);
    const deptName = depts.find(d => d.code === deptCode)?.name;
    for (let si = 0; si < studentIds.length; si++) {
      if (studentDepts[si] !== deptName) continue;
      const marks = rnd(Math.floor(exam.total * 0.45), exam.total);
      const pct   = (marks / exam.total) * 100;
      const grade = pct>=90?'A+':pct>=80?'A':pct>=70?'B+':pct>=60?'B':pct>=50?'C':'F';
      await pool.query(
        `INSERT INTO results (exam_id, student_id, marks_obtained, grade) VALUES ($1,$2,$3,$4)`,
        [exam.id, studentIds[si], marks, grade]
      );
    }
  }

  // ── Attendance (14 days) ──
  for (let day = 0; day < 14; day++) {
    const date = daysAgo(day);
    for (const dept of depts) {
      const cid = courseIds[dept.courses[0]];
      if (!cid) continue;
      const { rows: [sess] } = await pool.query(
        `INSERT INTO attendance_sessions (course_id, date) VALUES ($1,$2) RETURNING id`,
        [cid, date]
      );
      for (let si = 0; si < studentIds.length; si++) {
        if (studentDepts[si] !== dept.name) continue;
        const r      = Math.random();
        const status = r < 0.08 ? 'Absent' : r < 0.15 ? 'Late' : 'Present';
        await pool.query(
          `INSERT INTO attendance_records (session_id, student_id, status) VALUES ($1,$2,$3)`,
          [sess.id, studentIds[si], status]
        );
      }
    }
  }

  // ── Fees — semester-based, realistic per program ──
  //
  // Program durations (years):  CS=4, EE=4, BA=3, ME=4
  // Fee structure (per semester):
  //   Tuition  : dept-specific
  //   Exam fee : flat ₹2,500 per semester
  //   Library  : flat ₹1,500 per year (charged in sem 1 of each year)
  //   Hostel   : optional, ₹35,000/semester for ~40% of students
  //
  // Batch 2026 → joined 2022 → 4 years done → 8 sems (CS/EE/ME) or 6 sems (BA)
  // Batch 2027 → joined 2023 → 3 years done → 6 sems (CS/EE/ME) or 5 sems (BA, 3yr)
  // Batch 2028 → joined 2024 → 2 years done → 4 sems all

  const PROGRAM_YEARS: Record<string, number> = {
    'Computer Science': 4,
    'Electrical Engineering': 4,
    'Business Administration': 3,
    'Mechanical Engineering': 4,
  };

  const TUITION: Record<string, number> = {
    'Computer Science': 95000,
    'Electrical Engineering': 90000,
    'Business Administration': 75000,
    'Mechanical Engineering': 88000,
  };

  // Semester start dates — Jan and Jul of each academic year
  const semDate = (joinYear: number, semIndex: number): Date => {
    // semIndex 0-based: 0=Sem1(Jul yr1), 1=Sem2(Jan yr2), 2=Sem3(Jul yr2)...
    const yearOffset = Math.floor(semIndex / 2);
    const isOdd = semIndex % 2 === 0; // odd sems start Jul, even sems start Jan
    const d = new Date(joinYear + yearOffset, isOdd ? 6 : 0, 15); // Jul 15 or Jan 15
    return d;
  };

  const batchJoinYear: Record<string, number> = { '2026': 2022, '2027': 2023, '2028': 2024 };
  const batchCompletedYears: Record<string, number> = { '2026': 4, '2027': 3, '2028': 2 };

  const hostelStudents = new Set<number>();
  for (let si = 0; si < studentIds.length; si++) {
    if (Math.random() < 0.4) hostelStudents.add(si);
  }

  for (let si = 0; si < studentIds.length; si++) {
    const dept = studentDepts[si];
    const roll = (await pool.query(`SELECT roll_number, batch FROM students WHERE id=$1`, [studentIds[si]])).rows[0];
    const batch: string = roll.batch;
    const joinYear = batchJoinYear[batch] ?? 2022;
    const completedYears = batchCompletedYears[batch] ?? 4;
    const totalYears = PROGRAM_YEARS[dept] ?? 4;
    const completedSems = Math.min(completedYears * 2, totalYears * 2);
    const tuition = TUITION[dept] ?? 85000;
    const inHostel = hostelStudents.has(si);

    for (let sem = 0; sem < completedSems; sem++) {
      const due = semDate(joinYear, sem);
      const isPast = due < new Date();
      const isLastSem = sem === completedSems - 1;

      // Tuition fee
      const tStatus = isPast && !isLastSem ? 'Paid' : (isPast && Math.random() < 0.7 ? 'Paid' : 'Pending');
      const tPayDate = tStatus === 'Paid' ? new Date(due.getTime() + rnd(1, 10) * 86400000) : null;
      await pool.query(
        `INSERT INTO fees (student_id, amount, type, due_date, status, transaction_id, payment_date)
         VALUES ($1,$2,'Tuition',$3,$4,$5,$6)`,
        [studentIds[si], tuition, due, tStatus, tStatus === 'Paid' ? txId() : null, tPayDate]
      );

      // Exam fee every semester
      const eStatus = tStatus; // same payment behaviour
      const ePayDate = eStatus === 'Paid' ? new Date(due.getTime() + rnd(1, 5) * 86400000) : null;
      await pool.query(
        `INSERT INTO fees (student_id, amount, type, due_date, status, transaction_id, payment_date)
         VALUES ($1,$2,'Exam Fee',$3,$4,$5,$6)`,
        [studentIds[si], 2500, due, eStatus, eStatus === 'Paid' ? txId() : null, ePayDate]
      );

      // Library fee once per year (sem 0, 2, 4, 6 = start of each year)
      if (sem % 2 === 0) {
        const lStatus = isPast ? 'Paid' : 'Pending';
        const lPayDate = lStatus === 'Paid' ? new Date(due.getTime() + rnd(1, 7) * 86400000) : null;
        await pool.query(
          `INSERT INTO fees (student_id, amount, type, due_date, status, transaction_id, payment_date)
           VALUES ($1,$2,'Library',$3,$4,$5,$6)`,
          [studentIds[si], 1500, due, lStatus, lStatus === 'Paid' ? txId() : null, lPayDate]
        );
      }

      // Hostel fee every semester for hostel students
      if (inHostel) {
        const hStatus = isPast && !isLastSem ? 'Paid' : (isPast && Math.random() < 0.8 ? 'Paid' : 'Pending');
        const hPayDate = hStatus === 'Paid' ? new Date(due.getTime() + rnd(1, 12) * 86400000) : null;
        await pool.query(
          `INSERT INTO fees (student_id, amount, type, due_date, status, transaction_id, payment_date)
           VALUES ($1,$2,'Hostel',$3,$4,$5,$6)`,
          [studentIds[si], 35000, due, hStatus, hStatus === 'Paid' ? txId() : null, hPayDate]
        );
      }
    }
  }

  // ── Enrollments — each student enrolled in their dept's 2 courses ──
  for (let si = 0; si < studentIds.length; si++) {
    const dept = depts.find(d => d.name === studentDepts[si])!;
    for (const code of dept.courses) {
      await pool.query(
        `INSERT INTO enrollments (student_id, course_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
        [studentIds[si], courseIds[code]]
      );
    }
  }

  // ── Notifications ──
  const notifs = [
    { title:'Semester Exam Schedule Released', message:'End-semester exam timetable has been published. Check the academic portal for details.' },
    { title:'Fee Payment Reminder',            message:'Your tuition fee for this semester is due by the 15th. Pay on time to avoid late charges.' },
    { title:'Campus Placement Drive',          message:'TCS, Infosys and Wipro are visiting campus next week. Register on the placement portal.' },
    { title:'Holiday Notice',                  message:'Campus will remain closed on account of Diwali from Oct 28–30. Classes resume Oct 31.' },
    { title:'Library Book Return Notice',      message:'You have overdue books. Please return them to the library to avoid fines.' },
  ];
  for (const uid of [adminId, ...facultyIds, ...studentUserIds.slice(0,24)]) {
    const n = pick(notifs);
    await pool.query(
      `INSERT INTO notifications (recipient_id, sender_id, title, message, type, channel)
       VALUES ($1,$2,$3,$4,'info','inApp')`,
      [uid, adminId, n.title, n.message]
    );
  }

  // ── Timetable ──
  const days  = ['Monday','Tuesday','Wednesday','Thursday','Friday'];
  const slots = [['09:00','10:00'],['10:00','11:00'],['11:15','12:15'],['13:15','14:15'],['14:15','15:15']];
  const ttRows = [
    { batch:'CS-2026', teacher:'Dr. Ananya Sharma',  subjects:['CS101 - DSA','CS102 - DBMS','CS201 - OS','CS202 - Networks','Aptitude Lab'] },
    { batch:'EE-2026', teacher:'Prof. Raghav Menon', subjects:['EE101 - Circuits','EE201 - Digital','EE301 - Control','Maths','Workshop'] },
    { batch:'BA-2026', teacher:'Dr. Sana Khan',      subjects:['BA101 - Management','BA201 - Accounting','Marketing','Business Law','Case Study'] },
    { batch:'ME-2026', teacher:'Prof. Aditya Joshi', subjects:['ME101 - Mechanics','ME201 - Thermo','CAD Lab','Materials','Workshop'] },
  ];
  for (const tt of ttRows) {
    for (let di = 0; di < days.length; di++) {
      for (let si = 0; si < slots.length; si++) {
        await pool.query(
          `INSERT INTO timetable (day, start_time, end_time, subject, class_or_batch, teacher)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [days[di], slots[si][0], slots[si][1], tt.subjects[si % tt.subjects.length], tt.batch, tt.teacher]
        );
      }
    }
  }

  // ── Library ──
  const books = [
    { title:'Introduction to Algorithms',            author:'Cormen, Leiserson, Rivest', isbn:'9780262033848', cat:'Computer Science',   qty:8, avail:5 },
    { title:'Clean Code',                            author:'Robert C. Martin',          isbn:'9780132350884', cat:'Software Engineering',qty:10,avail:7 },
    { title:'Database System Concepts',              author:'Silberschatz et al.',       isbn:'9780078022159', cat:'Databases',           qty:7, avail:3 },
    { title:'Computer Networks',                     author:'Andrew Tanenbaum',          isbn:'9780132126953', cat:'Networking',          qty:5, avail:5 },
    { title:'Principles of Management',              author:'Koontz & Weihrich',         isbn:'9780071086516', cat:'Management',          qty:8, avail:6 },
    { title:'Engineering Mechanics: Statics',        author:'Meriam & Kraige',           isbn:'9781118919736', cat:'Mechanical',          qty:6, avail:4 },
    { title:'Microelectronic Circuits',              author:'Sedra & Smith',             isbn:'9780199339136', cat:'Electronics',         qty:5, avail:2 },
    { title:'Financial Accounting',                  author:'Narayanaswamy',             isbn:'9789332902152', cat:'Finance',             qty:9, avail:7 },
    { title:'Designing Data-Intensive Applications', author:'Martin Kleppmann',          isbn:'9781449373320', cat:'Databases',           qty:4, avail:2 },
    { title:'The Pragmatic Programmer',              author:'Hunt & Thomas',             isbn:'9780135957059', cat:'Software Engineering',qty:6, avail:4 },
  ];
  for (const b of books) {
    await pool.query(
      `INSERT INTO books (title, author, isbn, category, quantity, available) VALUES ($1,$2,$3,$4,$5,$6)`,
      [b.title, b.author, b.isbn, b.cat, b.qty, b.avail]
    );
  }

  // ── Hostel ──
  const rooms = [
    { name:'A-Block', room:'101', cap:3, occ:3, type:'Boys'  },
    { name:'A-Block', room:'102', cap:3, occ:2, type:'Boys'  },
    { name:'A-Block', room:'103', cap:3, occ:1, type:'Boys'  },
    { name:'B-Block', room:'201', cap:2, occ:2, type:'Girls' },
    { name:'B-Block', room:'202', cap:2, occ:1, type:'Girls' },
    { name:'B-Block', room:'203', cap:2, occ:0, type:'Girls' },
    { name:'C-Block', room:'301', cap:4, occ:4, type:'Boys'  },
    { name:'C-Block', room:'302', cap:4, occ:2, type:'Boys'  },
    { name:'D-Block', room:'401', cap:2, occ:2, type:'Girls' },
    { name:'D-Block', room:'402', cap:2, occ:1, type:'Girls' },
  ];
  for (const r of rooms) {
    await pool.query(
      `INSERT INTO hostel_rooms (name, room_number, capacity, occupied, type) VALUES ($1,$2,$3,$4,$5)`,
      [r.name, r.room, r.cap, r.occ, r.type]
    );
  }

  // ── Batches ──
  for (const dept of depts) {
    for (const yr of [2026,2027,2028]) {
      await pool.query(
        `INSERT INTO batches (year, department, name, sections, is_active, created_by) VALUES ($1,$2,$3,$4,TRUE,$5)`,
        [yr, dept.name, String(yr), ['A','B'], adminId]
      );
    }
  }

  // ── Institution Settings ──
  const y = new Date().getFullYear();
  await pool.query(
    `INSERT INTO institution_settings (institution_name, email_domain, contact_email, academic_year_start, academic_year_end, updated_by)
     VALUES ('ACE University','@university.edu','admin@aceuniversity.edu',$1,$2,$3)`,
    [y, y+1, adminId]
  );

  const u   = await pool.query('SELECT COUNT(*) FROM users');
  const s   = await pool.query('SELECT COUNT(*) FROM students');
  const f   = await pool.query('SELECT COUNT(*) FROM fees');
  const att = await pool.query('SELECT COUNT(*) FROM attendance_records');
  const res = await pool.query('SELECT COUNT(*) FROM results');
  const ex  = await pool.query('SELECT COUNT(*) FROM exams');
  console.log(`✅ Seed complete`);
  console.log(`   Users: ${u.rows[0].count} | Students: ${s.rows[0].count} | Exams: ${ex.rows[0].count}`);
  console.log(`   Results: ${res.rows[0].count} | Attendance records: ${att.rows[0].count} | Fees: ${f.rows[0].count}`);
  process.exit(0);
}

main().catch(err => { console.error(err); process.exit(1); });
