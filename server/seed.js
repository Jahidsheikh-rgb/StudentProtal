require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Exam = require('./models/Exam');

const seedData = async () => {
  await connectDB();
  try {
    let admin = await User.findOne({ studentId: 'Jahid-admin-01' });
    if (!admin) {
      const hashedAdminPass = await bcrypt.hash('jahid123', 10);
      admin = await User.create({
        name: 'Principal Anderson',
        studentId: 'Jahid-admin-01',
        password: hashedAdminPass,
        role: 'admin'
      });
      console.log('Created Admin -> ID: Jahid-admin-01 | Pass: hashedAdminPass');
    }

    let student = await User.findOne({ studentId: 'STD-101' });
    if (!student) {
      const hashedStudentPass = await bcrypt.hash('pass123', 10);
      student = await User.create({
        name: 'Ayaan Rahman',
        studentId: 'STD-101',
        gradeClass: 'Grade 9 - Section A',
        password: hashedStudentPass,
        role: 'student',
        xp: 120,
        streak: 3
      });
      console.log('Created Demo Student -> ID: STD-101 | Pass: hashedStudentPass');
    }

    const existingExam = await Exam.findOne({ title: 'Science & Math Mastery Challenge' });
    if (!existingExam) {
      await Exam.create({
        title: 'Science & Math Mastery Challenge',
        subject: 'STEM Foundations',
        difficulty: 'Medium',
        durationMinutes: 15,
        scheduledTime: new Date(Date.now() - 60000),
        assignedStudents: [student._id],
        createdBy: admin._id,
        questions: [
          {
            type: 'MCQ',
            topic: 'Algebra',
            questionText: 'If 3x + 7 = 22, what is the value of x?',
            marks: 2,
            options: ['3', '5', '7', '15'],
            correctOptionIndex: 1,
            explanation: 'Subtract 7 from 22 to get 15, then divide by 3: x = 5.'
          },
          {
            type: 'MCQ',
            topic: 'Solar System',
            questionText: 'Which planet is known as the Red Planet due to iron oxide on its surface?',
            marks: 2,
            options: ['Venus', 'Jupiter', 'Mars', 'Saturn'],
            correctOptionIndex: 2,
            explanation: 'Mars appears reddish because of iron oxide (rust) in its soil.'
          },
          {
            type: 'CQ',
            topic: 'Photosynthesis',
            questionText: 'Explain in 3-4 sentences how plants convert sunlight into chemical energy and why chlorophyll is essential.',
            marks: 6,
            explanation: 'Chlorophyll absorbs light energy to convert water and carbon dioxide into glucose and oxygen.'
          }
        ]
      });
      console.log('Created Demo Exam assigned to STD-101');
    }

    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedData();
