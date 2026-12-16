const express = require('express');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Get Student Dashboard (Assigned Exams + Past Submissions + Topic Mastery + XP)
router.get('/dashboard', protect, async (req, res) => {
  try {
    const [student, assignedExams, submissions] = await Promise.all([
      User.findById(req.user.id).select('-password'),
      Exam.find({ assignedStudents: req.user.id })
        .select('-questions.correctOptionIndex -questions.explanation')
        .sort({ scheduledTime: 1 }),
      Submission.find({ student: req.user.id })
        .populate('exam', 'title subject difficulty scheduledTime durationMinutes')
        .sort({ createdAt: -1 })
    ]);

    // Aggregate topic mastery across all exams
    const overallTopicMap = {};
    submissions.forEach((sub) => {
      (sub.topicBreakdown || []).forEach((tb) => {
        if (!overallTopicMap[tb.topic]) {
          overallTopicMap[tb.topic] = { topic: tb.topic, earned: 0, max: 0 };
        }
        overallTopicMap[tb.topic].earned += tb.earned;
        overallTopicMap[tb.topic].max += tb.max;
      });
    });

    const topicMastery = Object.values(overallTopicMap).map((item) => ({
      ...item,
      percentage: item.max > 0 ? Math.round((item.earned / item.max) * 100) : 0
    }));

    const allWeakTopics = topicMastery.filter((t) => t.percentage < 50).map((t) => t.topic);

    res.json({
      student,
      assignedExams,
      submissions,
      topicMastery,
      allWeakTopics
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single exam for taking test
router.get('/exam/:examId', protect, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId).select('-questions.correctOptionIndex -questions.explanation');
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    const isAssigned = exam.assignedStudents.some((id) => id.toString() === req.user.id);
    if (!isAssigned) {
      return res.status(403).json({ message: 'You are not authorized to attend this exam' });
    }

    const now = new Date();
    if (exam.scheduledTime && now < new Date(exam.scheduledTime)) {
      return res.status(400).json({ message: `Exam starts at ${new Date(exam.scheduledTime).toLocaleString()}` });
    }
    if (exam.deadlineTime && now > new Date(exam.deadlineTime)) {
      return res.status(400).json({ message: 'The deadline for this exam has passed.' });
    }

    const alreadySubmitted = await Submission.findOne({ exam: exam._id, student: req.user.id });
    if (alreadySubmitted) {
      return res.status(400).json({ message: 'You have already submitted this exam' });
    }

    res.json(exam);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit Exam
router.post('/submit-exam/:examId', protect, async (req, res) => {
  const { answers, timeTakenSeconds } = req.body;
  try {
    const exam = await Exam.findById(req.params.examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    const isAssigned = exam.assignedStudents.some((id) => id.toString() === req.user.id);
    if (!isAssigned) return res.status(403).json({ message: 'Not assigned to this exam' });

    const existingSub = await Submission.findOne({ exam: exam._id, student: req.user.id });
    if (existingSub) return res.status(400).json({ message: 'Exam already submitted' });

    let totalScore = 0;
    let maxPossibleScore = 0;
    let hasCq = false;
    const topicStats = {};
    const processedAnswers = [];

    exam.questions.forEach((q) => {
      maxPossibleScore += q.marks;
      if (!topicStats[q.topic]) topicStats[q.topic] = { earned: 0, max: 0 };
      topicStats[q.topic].max += q.marks;

      const studentAns = (answers || []).find((a) => a.questionId === q._id.toString()) || {};
      let marksObtained = 0;

      if (q.type === 'MCQ') {
        if (studentAns.selectedOption === q.correctOptionIndex) {
          marksObtained = q.marks;
        }
        totalScore += marksObtained;
        topicStats[q.topic].earned += marksObtained;
      } else {
        hasCq = true;
      }

      processedAnswers.push({
        questionId: q._id,
        type: q.type,
        questionText: q.questionText,
        topic: q.topic,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        explanation: q.explanation || '',
        selectedOption: studentAns.selectedOption,
        writtenAnswer: studentAns.writtenAnswer || '',
        marksObtained,
        maxMarks: q.marks
      });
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
    const xpEarned = 50 + Math.round(totalScore * 10);

    const submission = await Submission.create({
      exam: exam._id,
      student: req.user.id,
      answers: processedAnswers,
      totalScore,
      maxPossibleScore,
      xpEarned,
      timeTakenSeconds: timeTakenSeconds || 0,
      hasCq,
      isCqGraded: !hasCq,
      topicBreakdown,
      weakTopics
    });

    await User.findByIdAndUpdate(req.user.id, {
      $inc: { xp: xpEarned, streak: 1 }
    });

    res.status(201).json(submission);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
