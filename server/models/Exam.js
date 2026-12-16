const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  type: { type: String, enum: ['MCQ', 'CQ'], required: true },
  questionText: { type: String, required: true },
  topic: { type: String, required: true, trim: true },
  marks: { type: Number, required: true, min: 1 },
  explanation: { type: String, default: '' },
  options: [{ type: String }],
  correctOptionIndex: { type: Number }
});

const examSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subject: { type: String, default: 'General Studies', trim: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  durationMinutes: { type: Number, required: true, min: 1 },
  scheduledTime: { type: Date, required: true },
  deadlineTime: { type: Date },
  questions: [questionSchema],
  assignedStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Exam', examSchema);
