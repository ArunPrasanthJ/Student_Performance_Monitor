import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cors from 'cors';

const db = new Database('edu-pulse.db');
const JWT_SECRET = process.env.JWT_SECRET || 'edu-pulse-secret-key';

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'teacher', 'student'))
  );

  CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    section TEXT NOT NULL,
    teacher_id INTEGER,
    FOREIGN KEY(teacher_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    class_id INTEGER,
    roll_number TEXT,
    parent_contact TEXT,
    FOREIGN KEY(class_id) REFERENCES classes(id)
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('present', 'absent', 'late')),
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS marks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    subject TEXT NOT NULL,
    score INTEGER NOT NULL,
    max_score INTEGER NOT NULL,
    term TEXT NOT NULL,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );
`);

// Seed Admin if not exists
const adminExists = db.prepare('SELECT * FROM users WHERE role = ?').get('admin');
if (!adminExists) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
    'System Admin',
    'admin@edupulse.com',
    hashedPassword,
    'admin'
  );
}

// Random Data Seeding Function
function seedRandomData() {
  const studentCount = db.prepare('SELECT COUNT(*) as count FROM students').get().count;
  const term2MarksCount = db.prepare("SELECT COUNT(*) as count FROM marks WHERE term = 'Term 2'").get().count;
  
  if (studentCount >= 500 && term2MarksCount > 0) return; // Already seeded with bulk data and Term 2 marks

  console.log('Seeding bulk random data (500+ students, 25 teachers, 15 classes, Term 1 & 2 marks)...');

  // 1. Seed Teachers (25)
  const firstNames = ['James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Nancy', 'Daniel', 'Lisa', 'Matthew'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris'];
  
  const teacherIds: number[] = [];
  const teacherPass = bcrypt.hashSync('teacher123', 10);
  
  for (let i = 0; i < 25; i++) {
    const name = `${firstNames[i % firstNames.length]} ${lastNames[(i + 5) % lastNames.length]}`;
    const email = `teacher${i + 1}@edupulse.com`;
    try {
      const res = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
        name, email, teacherPass, 'teacher'
      );
      teacherIds.push(Number(res.lastInsertRowid));
    } catch (e) {
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) teacherIds.push(existing.id);
    }
  }

  // 2. Seed Classes (15)
  const classIds: number[] = [];
  const grades = ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'];
  const sections = ['A', 'B', 'C', 'D'];

  for (let i = 0; i < 15; i++) {
    const grade = grades[i % grades.length];
    const section = sections[Math.floor(i / grades.length) % sections.length];
    const teacherId = teacherIds[i % teacherIds.length];
    
    const res = db.prepare('INSERT INTO classes (name, section, teacher_id) VALUES (?, ?, ?)').run(
      grade, section, teacherId
    );
    classIds.push(Number(res.lastInsertRowid));
  }

  // 3. Seed Students (500)
  const studentIds: number[] = [];
  for (let i = 0; i < 500; i++) {
    const fName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const name = `${fName} ${lName}`;
    const email = `student${i + 1}@student.com`;
    const classId = classIds[Math.floor(Math.random() * classIds.length)];
    const roll = (1000 + i).toString();
    
    try {
      const res = db.prepare('INSERT INTO students (name, email, class_id, roll_number, parent_contact) VALUES (?, ?, ?, ?, ?)').run(
        name, email, classId, roll, `+1 555-0${1000 + i}`
      );
      studentIds.push(Number(res.lastInsertRowid));
    } catch (e) {
      // Skip duplicates
    }
  }

  // 4. Seed Attendance (Last 3 days for performance)
  const statuses = ['present', 'present', 'present', 'present', 'absent', 'late'];
  for (let d = 0; d < 3; d++) {
    const date = new Date();
    date.setDate(date.getDate() - d);
    const dateStr = date.toISOString().split('T')[0];
    
    const stmt = db.prepare('INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?)');
    const transaction = db.transaction((ids) => {
      for (const sid of ids) {
        stmt.run(sid, dateStr, statuses[Math.floor(Math.random() * statuses.length)]);
      }
    });
    transaction(studentIds);
  }

  // 5. Seed Marks (Term 1 & Term 2)
  const subjects = ['Mathematics', 'Science', 'English', 'History'];
  const stmtMarks = db.prepare('INSERT INTO marks (student_id, subject, score, max_score, term) VALUES (?, ?, ?, ?, ?)');
  const marksTransaction = db.transaction((ids) => {
    for (const sid of ids) {
      subjects.forEach(sub => {
        // Term 1
        stmtMarks.run(sid, sub, Math.floor(Math.random() * 30) + 60, 100, 'Term 1');
        // Term 2 (slightly better scores to show trend)
        stmtMarks.run(sid, sub, Math.floor(Math.random() * 30) + 70, 100, 'Term 2');
      });
    }
  });
  marksTransaction(studentIds);

  console.log('Bulk seeding complete.');
}

seedRandomData();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- MIDDLEWARE ---
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access denied' });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: 'Invalid token' });
      req.user = user;
      next();
    });
  };

  const authorizeRole = (roles: string[]) => {
    return (req: any, res: any, next: any) => {
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      next();
    };
  };

  // --- API ROUTES ---

  // Auth
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });

  // Secure all routes below this line
  app.use('/api', (req, res, next) => {
    if (req.path === '/auth/login') return next();
    authenticateToken(req, res, next);
  });

  // Students
  app.get('/api/students', (req: any, res) => {
    let query = `
      SELECT s.*, c.name as class_name 
      FROM students s 
      LEFT JOIN classes c ON s.class_id = c.id
    `;
    let params: any[] = [];

    if (req.user.role === 'teacher') {
      query += ` WHERE c.teacher_id = ?`;
      params.push(req.user.id);
    }

    const students = db.prepare(query).all(...params);
    res.json(students);
  });

  app.post('/api/students', authorizeRole(['admin', 'teacher']), (req, res) => {
    const { name, email, class_id, roll_number, parent_contact } = req.body;
    try {
      const result = db.prepare('INSERT INTO students (name, email, class_id, roll_number, parent_contact) VALUES (?, ?, ?, ?, ?)').run(
        name, email, class_id, roll_number, parent_contact
      );
      res.json({ id: result.lastInsertRowid });
    } catch (e) {
      res.status(400).json({ error: 'Student already exists or invalid data' });
    }
  });

  // Classes
  app.get('/api/classes', (req: any, res) => {
    let query = `
      SELECT c.*, u.name as teacher_name 
      FROM classes c 
      LEFT JOIN users u ON c.teacher_id = u.id
    `;
    let params: any[] = [];

    if (req.user.role === 'teacher') {
      query += ` WHERE c.teacher_id = ?`;
      params.push(req.user.id);
    }

    const classes = db.prepare(query).all(...params);
    res.json(classes);
  });

  app.post('/api/classes', authorizeRole(['admin']), (req, res) => {
    const { name, section, teacher_id } = req.body;
    const result = db.prepare('INSERT INTO classes (name, section, teacher_id) VALUES (?, ?, ?)').run(name, section, teacher_id);
    res.json({ id: result.lastInsertRowid });
  });

  // Students by Class
  app.get('/api/classes/:id/students', (req, res) => {
    const students = db.prepare('SELECT * FROM students WHERE class_id = ?').all(req.params.id);
    res.json(students);
  });

  // Teachers CRUD (Admin only)
  app.get('/api/teachers', (req, res) => {
    const teachers = db.prepare('SELECT id, name, email FROM users WHERE role = ?').all('teacher');
    res.json(teachers);
  });

  app.post('/api/teachers', authorizeRole(['admin']), (req, res) => {
    const { name, email, password } = req.body;
    const hashedPassword = bcrypt.hashSync(password || 'teacher123', 10);
    try {
      const result = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
        name, email, hashedPassword, 'teacher'
      );
      res.json({ id: result.lastInsertRowid });
    } catch (e) {
      res.status(400).json({ error: 'Teacher already exists or invalid data' });
    }
  });

  app.delete('/api/teachers/:id', authorizeRole(['admin']), (req, res) => {
    db.prepare('DELETE FROM users WHERE id = ? AND role = ?').run(req.params.id, 'teacher');
    res.json({ success: true });
  });

  app.put('/api/teachers/:id', authorizeRole(['admin']), (req, res) => {
    const { name, email } = req.body;
    db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ? AND role = ?').run(
      name, email, req.params.id, 'teacher'
    );
    res.json({ success: true });
  });

  // Attendance
  app.get('/api/attendance', (req: any, res) => {
    let query = `
      SELECT a.*, s.name as student_name 
      FROM attendance a 
      JOIN students s ON a.student_id = s.id
      JOIN classes c ON s.class_id = c.id
    `;
    let params: any[] = [];

    if (req.user.role === 'teacher') {
      query += ` WHERE c.teacher_id = ?`;
      params.push(req.user.id);
    }

    const attendance = db.prepare(query).all(...params);
    res.json(attendance);
  });

  app.post('/api/attendance', authorizeRole(['admin', 'teacher']), (req, res) => {
    const { student_id, date, status } = req.body;
    db.prepare('INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?)').run(student_id, date, status);
    res.json({ success: true });
  });

  // Marks
  app.get('/api/marks', (req: any, res) => {
    let query = `
      SELECT m.*, s.name as student_name 
      FROM marks m 
      JOIN students s ON m.student_id = s.id
      JOIN classes c ON s.class_id = c.id
    `;
    let params: any[] = [];

    if (req.user.role === 'teacher') {
      query += ` WHERE c.teacher_id = ?`;
      params.push(req.user.id);
    }

    const marks = db.prepare(query).all(...params);
    res.json(marks);
  });

  app.post('/api/marks', authorizeRole(['admin', 'teacher']), (req, res) => {
    const { student_id, subject, score, max_score, term } = req.body;
    db.prepare('INSERT INTO marks (student_id, subject, score, max_score, term) VALUES (?, ?, ?, ?, ?)').run(
      student_id, subject, score, max_score, term
    );
    res.json({ success: true });
  });

  // Dashboard Stats
  app.get('/api/stats', (req: any, res) => {
    let studentQuery = 'SELECT COUNT(*) as count FROM students s';
    let classQuery = 'SELECT COUNT(*) as count FROM classes c';
    let attendanceQuery = `
      SELECT 
        CAST(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100 as avg
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      JOIN classes c ON s.class_id = c.id
    `;
    let performanceQuery = `
      SELECT AVG(CAST(m.score AS FLOAT) / m.max_score * 100) as avg
      FROM marks m
      JOIN students s ON m.student_id = s.id
      JOIN classes c ON s.class_id = c.id
    `;
    let params: any[] = [];

    if (req.user.role === 'teacher') {
      studentQuery += ' JOIN classes c ON s.class_id = c.id WHERE c.teacher_id = ?';
      classQuery += ' WHERE c.teacher_id = ?';
      attendanceQuery += ' WHERE c.teacher_id = ?';
      performanceQuery += ' WHERE c.teacher_id = ?';
      params.push(req.user.id);
    }

    const totalStudents = db.prepare(studentQuery).get(...params).count;
    const totalTeachers = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'").get().count;
    const totalClasses = db.prepare(classQuery).get(...params).count;
    
    const attendanceStats = db.prepare(attendanceQuery).get(...params);
    const performanceStats = db.prepare(performanceQuery).get(...params);
    
    res.json({
      totalStudents,
      totalTeachers,
      totalClasses,
      avgAttendance: Math.round(attendanceStats.avg || 0),
      avgPerformance: Math.round(performanceStats.avg || 0)
    });
  });

  // Attendance Trends (Last 7 Days)
  app.get('/api/dashboard/attendance-trends', (req: any, res) => {
    let query = `
      SELECT a.date, 
             SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present,
             SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      JOIN classes c ON s.class_id = c.id
    `;
    let params: any[] = [];

    if (req.user.role === 'teacher') {
      query += ` WHERE c.teacher_id = ?`;
      params.push(req.user.id);
    }

    query += ` GROUP BY a.date ORDER BY a.date DESC LIMIT 7`;

    const trends = db.prepare(query).all(...params);
    res.json(trends.reverse());
  });

  // Performance Trends (Average by Term)
  app.get('/api/dashboard/performance-trends', (req: any, res) => {
    let query = `
      SELECT m.term as name, AVG(CAST(m.score AS FLOAT) / m.max_score * 100) as avg
      FROM marks m
      JOIN students s ON m.student_id = s.id
      JOIN classes c ON s.class_id = c.id
    `;
    let params: any[] = [];

    if (req.user.role === 'teacher') {
      query += ` WHERE c.teacher_id = ?`;
      params.push(req.user.id);
    }

    query += ` GROUP BY m.term ORDER BY m.term ASC`;

    const trends = db.prepare(query).all(...params);
    res.json(trends);
  });

  // Recent Activities
  app.get('/api/dashboard/recent-activities', (req: any, res) => {
    const activities: any[] = [];
    
    // Recent Students
    let studentQuery = "SELECT s.name, 'added as a new student' as action, 'Just now' as time FROM students s";
    let studentParams: any[] = [];
    if (req.user.role === 'teacher') {
      studentQuery += " JOIN classes c ON s.class_id = c.id WHERE c.teacher_id = ?";
      studentParams.push(req.user.id);
    }
    studentQuery += " ORDER BY s.id DESC LIMIT 2";
    const recentStudents = db.prepare(studentQuery).all(...studentParams);
    activities.push(...recentStudents);

    // Recent Marks
    let marksQuery = `
      SELECT s.name as user, 'uploaded marks for ' || m.subject as action, 'Recently' as time 
      FROM marks m 
      JOIN students s ON m.student_id = s.id 
      JOIN classes c ON s.class_id = c.id
    `;
    let marksParams: any[] = [];
    if (req.user.role === 'teacher') {
      marksQuery += " WHERE c.teacher_id = ?";
      marksParams.push(req.user.id);
    }
    marksQuery += " ORDER BY m.id DESC LIMIT 2";
    const recentMarks = db.prepare(marksQuery).all(...marksParams);
    activities.push(...recentMarks);

    res.json(activities);
  });

  // All Activities
  app.get('/api/dashboard/all-activities', (req, res) => {
    const activities: any[] = [];
    
    const recentStudents = db.prepare("SELECT name, 'added as a new student' as action, 'Just now' as time FROM students ORDER BY id DESC LIMIT 10").all();
    activities.push(...recentStudents);

    const recentMarks = db.prepare(`
      SELECT s.name as user, 'uploaded marks for ' || m.subject as action, 'Recently' as time 
      FROM marks m 
      JOIN students s ON m.student_id = s.id 
      ORDER BY m.id DESC LIMIT 10
    `).all();
    activities.push(...recentMarks);

    res.json(activities);
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduPulse Server running on http://localhost:${PORT}`);
  });
}

startServer();
