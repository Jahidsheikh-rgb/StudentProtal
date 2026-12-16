const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ['MCQ', 'CQ'], required: true },
  questionText: { type: String },
  topic: { type: String, required: true },
  options: [{ type: String }],
  correctOptionIndex: { type: Number },
  explanation: { type: String, default: '' },
  selectedOption: { type: Number },
  writtenAnswer: { type: String },
  marksObtained: { type: Number, default: 0 },
  maxMarks: { type: Number, required: true },
  teacherFeedback: { type: String, default: '' }
});

const topicBreakdownSchema = new mongoose.Schema({
  topic: { type: String, required: true },
  earned: { type: Number, required: true },
  max: { type: Number, required: true },
  percentage: { type: Number, required: true }
}, { _id: false });

const submissionSchema = new mongoose.Schema({
  exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  answers: [answerSchema],
  totalScore: { type: Number, default: 0 },
  maxPossibleScore: { type: Number, required: true },
  xpEarned: { type: Number, default: 0 },
  timeTakenSeconds: { type: Number, default: 0 },
  hasCq: { type: Boolean, default: false },
  isCqGraded: { type: Boolean, default: false },
  topicBreakdown: [topicBreakdownSchema],
  weakTopics: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Submission', submissionSchema);
