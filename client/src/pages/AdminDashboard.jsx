import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  FilePlus2,
  ClipboardCheck,
  Sparkles,
  LogOut,
  Plus,
  Trash2,
  Search,
  KeyRound,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import API from '../api';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('students');
  const [stats, setStats] = useState({
    studentCount: 0,
    examCount: 0,
    submissionCount: 0,
    pendingCqCount: 0,
    avgPercentage: 0
  });
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [searchStudent, setSearchStudent] = useState('');
  const [bannerError, setBannerError] = useState('');

  // Create Student Form
  const [studentForm, setStudentForm] = useState({
    name: '',
    studentId: '',
    gradeClass: 'Grade 9',
    password: ''
  });

  // Create Exam Form
  const [examForm, setExamForm] = useState({
    title: '',
    subject: 'Mathematics',
    difficulty: 'Medium',
    durationMinutes: 20,
    scheduledTime: '',
    deadlineTime: '',
    assignedStudents: []
  });

  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState({
    type: 'MCQ',
    questionText: '',
    topic: '',
    marks: 2,
    explanation: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0
  });

  // CQ Grading state
  const [cqGrades, setCqGrades] = useState({});

  const fetchData = async () => {
    setBannerError('');
    try {
      const [stRes, sRes, eRes, subRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/students'),
        API.get('/admin/exams'),
        API.get('/admin/submissions')
      ]);
      setStats(stRes.data);
      setStudents(sRes.data);
      setExams(eRes.data);
      setSubmissions(subRes.data);
    } catch (err) {
      setBannerError(err.response?.data?.message || 'Error loading admin data.');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      await API.post('/admin/create-student', studentForm);
      alert(`Student ${studentForm.name} (${studentForm.studentId}) created!`);
      setStudentForm({ name: '', studentId: '', gradeClass: 'Grade 9', password: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating student');
    }
  };

  const handleResetPassword = async (student) => {
    const newPass = window.prompt(`Enter new password for ${student.name} (${student.studentId}):`);
    if (!newPass) return;
    try {
      await API.put(`/admin/reset-student-password/${student._id}`, { password: newPass });
      alert('Password updated!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update password');
    }
  };

  const addQuestion = () => {
    if (!currentQ.questionText.trim() || !currentQ.topic.trim()) {
      return alert('Please enter both Question Text and Topic Name.');
    }
    if (currentQ.type === 'MCQ' && currentQ.options.some((o) => !o.trim())) {
      return alert('Please fill all 4 MCQ options.');
    }
    setQuestions([...questions, currentQ]);
    setCurrentQ({
      type: 'MCQ',
      questionText: '',
      topic: '',
      marks: 2,
      explanation: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0
    });
  };

  const removeQuestion = (idx) => {
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const toggleStudentSelection = (id) => {
    setExamForm((prev) => ({
      ...prev,
      assignedStudents: prev.assignedStudents.includes(id)
        ? prev.assignedStudents.filter((sid) => sid !== id)
        : [...prev.assignedStudents, id]
    }));
  };

  const selectAllStudents = () => {
    if (examForm.assignedStudents.length === students.length) {
      setExamForm({ ...examForm, assignedStudents: [] });
    } else {
      setExamForm({ ...examForm, assignedStudents: students.map((s) => s._id) });
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    setBannerError('');
    if (!examForm.title.trim()) return alert('Enter an exam title.');
    if (!examForm.scheduledTime) return alert('Select a scheduled start date & time.');
    if (questions.length === 0) return alert('Add at least one MCQ or CQ question.');
    if (examForm.assignedStudents.length === 0) return alert('Select at least one student.');

    try {
      await API.post('/admin/create-exam', { ...examForm, questions });
      alert('Exam created and sent to assigned students!');
      setExamForm({
        title: '',
        subject: 'Mathematics',
        difficulty: 'Medium',
        durationMinutes: 20,
        scheduledTime: '',
        deadlineTime: '',
        assignedStudents: []
      });
      setQuestions([]);
      fetchData();
      setActiveTab('exams');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create exam (403/500). Please re-login as Admin.';
      setBannerError(msg);
      alert(msg);
    }
  };

  const handleDeleteExam = async (id) => {
    if (!window.confirm('Delete this exam and its submissions?')) return;
    try {
      await API.delete(`/admin/exam/${id}`);
      fetchData();
    } catch (err) {
      alert('Error deleting exam');
    }
  };

  const handleGradeSubmission = async (submission) => {
    const gradedAnswers = submission.answers
      .filter((a) => a.type === 'CQ')
      .map((a) => {
        const key = `${submission._id}_${a.questionId}`;
        return {
          questionId: a.questionId,
          marksObtained: cqGrades[key]?.marks ?? a.marksObtained,
          teacherFeedback: cqGrades[key]?.feedback ?? a.teacherFeedback ?? ''
        };
      });

    try {
      await API.put(`/admin/grade-submission/${submission._id}`, { gradedAnswers });
      alert('CQ Graded, Feedback Saved & Weakness Topics Updated!');
      fetchData();
    } catch (err) {
      alert('Error saving grades');
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchStudent.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchStudent.toLowerCase())
  );

  return (
    <div>
      <div className="navbar">
        <div className="brand-logo">
          <Sparkles size={22} color="#f59e0b" />
          <span>ScholarQuest</span>
          <span className="brand-pill">Admin Studio</span>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            className={`btn btn-ghost ${activeTab === 'students' ? 'active' : ''}`}
            onClick={() => setActiveTab('students')}
          >
            <Users size={16} /> Students ({students.length})
          </button>
          <button
            className={`btn btn-ghost ${activeTab === 'create-exam' ? 'active' : ''}`}
            onClick={() => setActiveTab('create-exam')}
          >
            <FilePlus2 size={16} /> Create Exam
          </button>
          <button
            className={`btn btn-ghost ${activeTab === 'exams' ? 'active' : ''}`}
            onClick={() => setActiveTab('exams')}
          >
            Exams ({exams.length})
          </button>
          <button
            className={`btn btn-ghost ${activeTab === 'grade' ? 'active' : ''}`}
            onClick={() => setActiveTab('grade')}
          >
            <ClipboardCheck size={16} /> Grade CQ
            {stats.pendingCqCount > 0 && (
              <span className="badge badge-warning" style={{ marginLeft: '4px' }}>
                {stats.pendingCqCount}
              </span>
            )}
          </button>
          <button className="btn btn-danger" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      <div className="container">
        {bannerError && (
          <div
            style={{
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              color: '#991b1b',
              padding: '12px 16px',
              borderRadius: '12px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontWeight: 600
            }}
          >
            <AlertCircle size={20} />
            <span>{bannerError}</span>
          </div>
        )}

        {/* KPI Summary Row */}
        <div className="grid-4" style={{ marginBottom: '22px' }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 700 }}>ENROLLED STUDENTS</span>
            <h2 style={{ fontSize: '28px', marginTop: '4px', color: '#4f46e5' }}>{stats.studentCount}</h2>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 700 }}>ACTIVE EXAMS</span>
            <h2 style={{ fontSize: '28px', marginTop: '4px', color: '#0f172a' }}>{stats.examCount}</h2>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 700 }}>PENDING CQ REVIEWS</span>
            <h2 style={{ fontSize: '28px', marginTop: '4px', color: '#f59e0b' }}>{stats.pendingCqCount}</h2>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 700 }}>CLASS AVG SCORE</span>
            <h2 style={{ fontSize: '28px', marginTop: '4px', color: '#10b981' }}>{stats.avgPercentage}%</h2>
          </div>
        </div>

        {/* TAB 1: STUDENTS */}
        {activeTab === 'students' && (
          <div className="grid-2">
            <div className="card">
              <h3 style={{ marginBottom: '14px' }}>Create Student Credentials</h3>
              <form onSubmit={handleCreateStudent}>
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="e.g., Nusrat Jahan"
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                  required
                />
                <div className="grid-2" style={{ gap: '12px' }}>
                  <div>
                    <label>Student ID (Login Username)</label>
                    <input
                      type="text"
                      placeholder="e.g., STD-102"
                      value={studentForm.studentId}
                      onChange={(e) => setStudentForm({ ...studentForm, studentId: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label>Class / Grade</label>
                    <input
                      type="text"
                      placeholder="e.g., Grade 9 - A"
                      value={studentForm.gradeClass}
                      onChange={(e) => setStudentForm({ ...studentForm, gradeClass: e.target.value })}
                    />
                  </div>
                </div>
                <label>Assign Password</label>
                <input
                  type="text"
                  placeholder="Set initial login password"
                  value={studentForm.password}
                  onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                  required
                />
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Plus size={18} /> Create Student Account
                </button>
              </form>
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3>Student Roster</h3>
                <div style={{ position: 'relative', width: '200px' }}>
                  <input
                    type="text"
                    placeholder="Search name or ID..."
                    style={{ marginBottom: 0, paddingLeft: '32px' }}
                    value={searchStudent}
                    onChange={(e) => setSearchStudent(e.target.value)}
                  />
                  <Search size={15} color="#64748b" style={{ position: 'absolute', left: '10px', top: '13px' }} />
                </div>
              </div>

              <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
                {filteredStudents.map((s) => (
                  <div
                    key={s._id}
                    style={{
                      padding: '12px',
                      borderBottom: '1px solid #e2e8f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <strong>{s.name}</strong>{' '}
                      <span className="badge badge-primary">{s.studentId}</span>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                        {s.gradeClass} • {s.xp || 0} XP
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                      onClick={() => handleResetPassword(s)}
                    >
                      <KeyRound size={14} /> Reset Pass
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CREATE EXAM */}
        {activeTab === 'create-exam' && (
          <div className="card">
            <h3 style={{ marginBottom: '16px' }}>Design Exam (MCQ + CQ) & Assign Students</h3>
            <div className="grid-2">
              <div>
                <label>Exam Title</label>
                <input
                  type="text"
                  placeholder="e.g., Mid-Term Physics & Algebra Assessment"
                  value={examForm.title}
                  onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                />

                <div className="grid-2" style={{ gap: '12px' }}>
                  <div>
                    <label>Subject</label>
                    <input
                      type="text"
                      placeholder="e.g., Science"
                      value={examForm.subject}
                      onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })}
                    />
                  </div>
                  <div>
                    <label>Difficulty Badge</label>
                    <select
                      value={examForm.difficulty}
                      onChange={(e) => setExamForm({ ...examForm, difficulty: e.target.value })}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2" style={{ gap: '12px' }}>
                  <div>
                    <label>Duration (Minutes)</label>
                    <input
                      type="number"
                      min="1"
                      value={examForm.durationMinutes}
                      onChange={(e) => setExamForm({ ...examForm, durationMinutes: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label>Start Date & Time</label>
                    <input
                      type="datetime-local"
                      value={examForm.scheduledTime}
                      onChange={(e) => setExamForm({ ...examForm, scheduledTime: e.target.value })}
                    />
                  </div>
                </div>

                <label>Submission Deadline (Optional)</label>
                <input
                  type="datetime-local"
                  value={examForm.deadlineTime}
                  onChange={(e) => setExamForm({ ...examForm, deadlineTime: e.target.value })}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ margin: 0 }}>
                    Assign Students ({examForm.assignedStudents.length} selected)
                  </label>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                    onClick={selectAllStudents}
                  >
                    {examForm.assignedStudents.length === students.length ? 'Clear All' : 'Select All'}
                  </button>
                </div>

                <div
                  style={{
                    maxHeight: '170px',
                    overflowY: 'auto',
                    border: '1.5px solid #e2e8f0',
                    padding: '10px',
                    borderRadius: '10px',
                    background: '#f8fafc'
                  }}
                >
                  {students.map((s) => (
                    <label
                      key={s._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '6px',
                        cursor: 'pointer',
                        marginBottom: '2px'
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ width: 'auto', margin: 0 }}
                        checked={examForm.assignedStudents.includes(s._id)}
                        onChange={() => toggleStudentSelection(s._id)}
                      />
                      <span>
                        <strong>{s.name}</strong> ({s.studentId}) — <small>{s.gradeClass}</small>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Question Builder Box */}
              <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                <h4 style={{ marginBottom: '10px' }}>Question Builder</h4>
                <div className="grid-2" style={{ gap: '10px' }}>
                  <div>
                    <label>Question Type</label>
                    <select
                      value={currentQ.type}
                      onChange={(e) => setCurrentQ({ ...currentQ, type: e.target.value })}
                    >
                      <option value="MCQ">MCQ (Auto-Graded)</option>
                      <option value="CQ">CQ (Written / Teacher Graded)</option>
                    </select>
                  </div>
                  <div>
                    <label>Topic Tag (Weakness Tracker)</label>
                    <input
                      type="text"
                      placeholder="e.g., Fractions, Optics"
                      value={currentQ.topic}
                      onChange={(e) => setCurrentQ({ ...currentQ, topic: e.target.value })}
                    />
                  </div>
                </div>

                <label>Question Prompt</label>
                <textarea
                  rows="2"
                  placeholder="Write question here..."
                  value={currentQ.questionText}
                  onChange={(e) => setCurrentQ({ ...currentQ, questionText: e.target.value })}
                />

                <div className="grid-2" style={{ gap: '10px' }}>
                  <div>
                    <label>Marks</label>
                    <input
                      type="number"
                      min="1"
                      value={currentQ.marks}
                      onChange={(e) => setCurrentQ({ ...currentQ, marks: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label>Solution Hint / Explanation (Shown after exam)</label>
                    <input
                      type="text"
                      placeholder="Optional explanation"
                      value={currentQ.explanation}
                      onChange={(e) => setCurrentQ({ ...currentQ, explanation: e.target.value })}
                    />
                  </div>
                </div>

                {currentQ.type === 'MCQ' && (
                  <div>
                    <label>Options (Select radio button for correct answer)</label>
                    {currentQ.options.map((opt, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="radio"
                          name="correctOpt"
                          style={{ width: 'auto' }}
                          checked={currentQ.correctOptionIndex === idx}
                          onChange={() => setCurrentQ({ ...currentQ, correctOptionIndex: idx })}
                        />
                        <input
                          type="text"
                          placeholder={`Option ${idx + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const updated = [...currentQ.options];
                            updated[idx] = e.target.value;
                            setCurrentQ({ ...currentQ, options: updated });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <button type="button" className="btn btn-outline" style={{ width: '100%' }} onClick={addQuestion}>
                  <Plus size={16} /> Add Question to List
                </button>
              </div>
            </div>

            {/* Added Questions Preview */}
            {questions.length > 0 && (
              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <h4 style={{ marginBottom: '10px' }}>
                  Exam Question Paper Preview ({questions.length} Questions •{' '}
                  {questions.reduce((acc, q) => acc + q.marks, 0)} Total Marks)
                </h4>
                {questions.map((q, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      background: '#f8fafc',
                      borderRadius: '10px',
                      marginBottom: '8px'
                    }}
                  >
                    <div>
                      <span className={`badge ${q.type === 'MCQ' ? 'badge-primary' : 'badge-warning'}`}>{q.type}</span>{' '}
                      <span className="badge badge-success">{q.topic}</span>{' '}
                      <strong>Q{i + 1}:</strong> {q.questionText} ({q.marks}m)
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ padding: '6px 10px' }}
                      onClick={() => removeQuestion(i)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn btn-success"
              style={{ marginTop: '20px', width: '100%', padding: '14px', fontSize: '15px' }}
              onClick={handleCreateExam}
            >
              <CheckCircle2 size={18} /> Publish & Send Exam to Selected Students
            </button>
          </div>
        )}

        {/* TAB 3: PUBLISHED EXAMS */}
        {activeTab === 'exams' && (
          <div>
            {exams.map((ex) => (
              <div className="card" key={ex._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                    <h3>{ex.title}</h3>
                    <span className="badge badge-primary">{ex.subject}</span>
                    <span className="badge badge-warning">{ex.difficulty}</span>
                  </div>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>
                    Start: {new Date(ex.scheduledTime).toLocaleString()} • Duration: {ex.durationMinutes} mins • Questions:{' '}
                    {ex.questions.length}
                  </p>
                  <div style={{ marginTop: '8px' }}>
                    <small style={{ fontWeight: 700 }}>Assigned Students: </small>
                    {ex.assignedStudents.map((st) => (
                      <span key={st._id} className="badge badge-success" style={{ marginRight: '4px' }}>
                        {st.name} ({st.studentId})
                      </span>
                    ))}
                  </div>
                </div>
                <button className="btn btn-danger" onClick={() => handleDeleteExam(ex._id)}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: GRADE CQ */}
        {activeTab === 'grade' && (
          <div>
            {submissions.length === 0 ? (
              <div className="card">No student submissions yet.</div>
            ) : (
              submissions.map((sub) => (
                <div className="card" key={sub._id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3>{sub.exam?.title}</h3>
                      <p style={{ fontSize: '14px', color: '#475569' }}>
                        Student: <strong>{sub.student?.name}</strong> ({sub.student?.studentId}) •{' '}
                        {sub.student?.gradeClass}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: '#4f46e5' }}>
                        {sub.totalScore} / {sub.maxPossibleScore}
                      </div>
                      {sub.hasCq && !sub.isCqGraded ? (
                        <span className="badge badge-warning">Needs CQ Grading</span>
                      ) : (
                        <span className="badge badge-success">Graded</span>
                      )}
                    </div>
                  </div>

                  {sub.answers
                    .filter((a) => a.type === 'CQ')
                    .map((cq) => {
                      const key = `${sub._id}_${cq.questionId}`;
                      return (
                        <div
                          key={cq.questionId}
                          style={{
                            background: '#f8fafc',
                            padding: '14px',
                            marginTop: '12px',
                            borderRadius: '12px',
                            border: '1px solid #e2e8f0'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>CQ: {cq.questionText}</strong>
                            <span className="badge badge-primary">
                              Topic: {cq.topic} • Max {cq.maxMarks}m
                            </span>
                          </div>
                          <p
                            style={{
                              margin: '10px 0',
                              padding: '10px',
                              background: 'white',
                              borderRadius: '8px',
                              whiteSpace: 'pre-wrap'
                            }}
                          >
                            {cq.writtenAnswer || '(Student left answer blank)'}
                          </p>
                          <div className="grid-2" style={{ gap: '12px' }}>
                            <div>
                              <label>Award Marks (0 - {cq.maxMarks})</label>
                              <input
                                type="number"
                                min="0"
                                max={cq.maxMarks}
                                defaultValue={cq.marksObtained}
                                onChange={(e) =>
                                  setCqGrades({
                                    ...cqGrades,
                                    [key]: {
                                      ...cqGrades[key],
                                      marks: e.target.value
                                    }
                                  })
                                }
                              />
                            </div>
                            <div>
                              <label>Teacher Feedback Note</label>
                              <input
                                type="text"
                                placeholder="e.g., Great explanation of chlorophyll!"
                                defaultValue={cq.teacherFeedback}
                                onChange={(e) =>
                                  setCqGrades({
                                    ...cqGrades,
                                    [key]: {
                                      ...cqGrades[key],
                                      feedback: e.target.value
                                    }
                                  })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}

                  {sub.hasCq && (
                    <button
                      className="btn btn-primary"
                      style={{ marginTop: '12px' }}
                      onClick={() => handleGradeSubmission(sub)}
                    >
                      Save CQ Grades & Update Student Weakness Report
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
