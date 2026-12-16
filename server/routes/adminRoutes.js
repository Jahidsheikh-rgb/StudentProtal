const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const { protect, adminOnly } = require('../middleware/auth');
const router = express.Router();

// Admin Dashboard Analytics
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const [studentCount, examCount, submissions] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Exam.countDocuments(),
      Submission.find()
    ]);

    const pendingCqCount = submissions.filter((s) => s.hasCq && !s.isCqGraded).length;
    const avgPercentage = submissions.length
      ? Math.round(
          submissions.reduce((acc, s) => acc + (s.maxPossibleScore ? (s.totalScore / s.maxPossibleScore) * 100 : 0), 0) /
            submissions.length
        )
      : 0;

    res.json({
      studentCount,
      examCount,
      submissionCount: submissions.length,
      pendingCqCount,
      avgPercentage
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create a student with custom ID & password
router.post('/create-student', protect, adminOnly, async (req, res) => {
  const { name, studentId, password, gradeClass } = req.body;
  try {
    if (!name || !studentId || !password) {
      return res.status(400).json({ message: 'Name, Student ID, and Password are required' });
    }
    const existing = await User.findOne({ studentId: studentId.trim() });
    if (existing) return res.status(400).json({ message: 'Student ID already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const student = await User.create({
      name: name.trim(),
      studentId: studentId.trim(),
      gradeClass: gradeClass?.trim() || 'Grade 10',
      password: hashedPassword,
      role: 'student'
    });

    res.status(201).json({
      message: 'Student created successfully',
      student: {
        _id: student._id,
        name: student.name,
        studentId: student.studentId,
        gradeClass: student.gradeClass
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Reset Student Password
router.put('/reset-student-password/:id', protect, adminOnly, async (req, res) => {
  const { password } = req.body;
  try {
    if (!password) return res.status(400).json({ message: 'New password is required' });
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.findByIdAndUpdate(req.params.id, { password: hashedPassword });
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all students
router.get('/students', protect, adminOnly, async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('-password').sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create Exam (MCQ + CQ) & assign to specific students
router.post('/create-exam', protect, adminOnly, async (req, res) => {
  const { title, subject, difficulty, durationMinutes, scheduledTime, deadlineTime, questions, assignedStudents } = req.body;
  try {
    if (!title || !durationMinutes || !scheduledTime || !questions?.length || !assignedStudents?.length) {
      return res.status(400).json({ message: 'Please provide title, schedule, questions, and at least one student.' });
    }

    const exam = await Exam.create({
      title,
      subject: subject || 'General',
      difficulty: difficulty || 'Medium',
      durationMinutes: Number(durationMinutes),
      scheduledTime,
      deadlineTime: deadlineTime || null,
      questions,
      assignedStudents,
      createdBy: req.user.id
    });
    res.status(201).json(exam);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all exams
router.get('/exams', protect, adminOnly, async (req, res) => {
  try {
    const exams = await Exam.find().populate('assignedStudents', 'name studentId gradeClass').sort({ createdAt: -1 });
    res.json(exams);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete an exam
router.delete('/exam/:id', protect, adminOnly, async (req, res) => {
  try {
    await Exam.findByIdAndDelete(req.params.id);
    await Submission.deleteMany({ exam: req.params.id });
    res.json({ message: 'Exam removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all submissions for grading
router.get('/submissions', protect, adminOnly, async (req, res) => {
  try {
    const submissions = await Submission.find()
      .populate('exam', 'title subject')
      .populate('student', 'name studentId gradeClass')
      .sort({ createdAt: -1 });
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Grade CQ Answers, Add Teacher Feedback & Recalculate Weakness Topics
router.put('/grade-submission/:submissionId', protect, adminOnly, async (req, res) => {
  const { gradedAnswers } = req.body; // [{ questionId, marksObtained, teacherFeedback }]
  try {
    const submission = await Submission.findById(req.params.submissionId);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    const previousScore = submission.totalScore;
    let totalScore = 0;
    const topicStats = {};

    submission.answers.forEach((ans) => {
      if (ans.type === 'CQ') {
        const graded = gradedAnswers.find((g) => g.questionId === ans.questionId.toString());
        if (graded) {
          ans.marksObtained = Math.min(ans.maxMarks, Math.max(0, Number(graded.marksObtained)));
          if (graded.teacherFeedback !== undefined) {
            ans.teacherFeedback = graded.teacherFeedback;
          }
        }
      }
      totalScore += ans.marksObtained;

      if (!topicStats[ans.topic]) topicStats[ans.topic] = { earned: 0, max: 0 };
      topicStats[ans.topic].earned += ans.marksObtained;
      topicStats[ans.topic].max += ans.maxMarks;
    });

    const topicBreakdown = Object.keys(topicStats).map((topic) => {
      const pct = topicStats[topic].max > 0 ? Math.round((topicStats[topic].earned / topicStats[topic].max) * 100) : 0;
      return {
        topic,
        earned: topicStats[topic].earned,
        max: topicStats[topic].max,
        percentage: pct
      };
    });

    const weakTopics = topicBreakdown.filter((t) => t.percentage < 50).map((t) => t.topic);

    const scoreDelta = Math.max(0, totalScore - previousScore);
    const extraXp = Math.round(scoreDelta * 10);

    submission.totalScore = totalScore;
    submission.topicBreakdown = topicBreakdown;
    submission.weakTopics = weakTopics;
    submission.isCqGraded = true;
    submission.xpEarned += extraXp;
    await submission.save();

    if (extraXp > 0) {
      await User.findByIdAndUpdate(submission.student, { $inc: { xp: extraXp } });
    }

    res.json(submission);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
