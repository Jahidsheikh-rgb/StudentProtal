import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Trophy,
  Target,
  Clock,
  Play,
  CheckCircle,
  AlertTriangle,
  Eye,
  LogOut,
  Sparkles,
  X
} from 'lucide-react';
import API from '../api';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const [data, setData] = useState({
    student: storedUser,
    assignedExams: [],
    submissions: [],
    topicMastery: [],
    allWeakTopics: []
  });
  const [selectedReview, setSelectedReview] = useState(null);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await API.get('/student/dashboard');
        setData(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    loadDashboard();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const xp = data.student?.xp || 0;
  const level = Math.floor(xp / 200) + 1;
  const levelProgress = Math.round(((xp % 200) / 200) * 100);
  const submittedExamIds = new Set(data.submissions.map((s) => s.exam?._id));

  return (
    <div>
      {/* Gamified Header */}
      <div className="navbar">
        <div className="brand-logo">
          <Sparkles size={22} color="#f59e0b" />
          <span>ScholarQuest</span>
          <span className="brand-pill">Level {level} Scholar</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '6px 12px', borderRadius: '999px', fontSize: '13px', fontWeight: 700 }}>
            <Flame size={16} color="#fb923c" /> {data.student?.streak || 1} Day Streak
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '6px 12px', borderRadius: '999px', fontSize: '13px', fontWeight: 700 }}>
            <Trophy size={16} color="#facc15" /> {xp} XP
          </div>
          <button className="btn btn-danger" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      <div className="container">
        {/* Welcome Hero Banner */}
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
            color: 'white',
            border: 'none'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: 800 }}>
                Welcome back, {data.student?.name}!
              </h2>
              <p style={{ color: '#e0e7ff', fontSize: '14px', marginTop: '4px' }}>
                ID: <strong>{data.student?.studentId}</strong> • {data.student?.gradeClass || 'Student'}
              </p>
            </div>
            <div style={{ minWidth: '240px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px', fontWeight: 700 }}>
                <span>Level {level} Progress</span>
                <span>{xp % 200} / 200 XP to Level {level + 1}</span>
              </div>
              <div className="progress-track" style={{ background: 'rgba(255,255,255,0.25)' }}>
                <div className="progress-fill" style={{ width: `${levelProgress}%`, background: '#facc15' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Topic Mastery & Weakness Radar */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Target size={20} color="#4f46e5" /> Topic Mastery & Weakness Radar
            </h3>
            {data.allWeakTopics.length > 0 ? (
              <span className="badge badge-danger">
                <AlertTriangle size={14} /> Focus Needed: {data.allWeakTopics.join(', ')}
              </span>
            ) : (
              <span className="badge badge-success">All Practiced Topics Above 50%</span>
            )}
          </div>

          {data.topicMastery.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '14px' }}>
              Complete your first exam to unlock topic-by-topic strength and weakness bars!
            </p>
          ) : (
            <div className="grid-2" style={{ gap: '14px' }}>
              {data.topicMastery.map((item) => {
                const isWeak = item.percentage < 50;
                return (
                  <div
                    key={item.topic}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: isWeak ? '#fff1f2' : '#f8fafc',
                      border: `1px solid ${isWeak ? '#fecdd3' : '#e2e8f0'}`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '14px' }}>
                      <strong>{item.topic}</strong>
                      <span style={{ fontWeight: 800, color: isWeak ? '#e11d48' : '#059669' }}>
                        {item.percentage}% ({item.earned}/{item.max})
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${item.percentage}%`,
                          background: isWeak ? '#ef4444' : '#10b981'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid-2">
          {/* Assigned Exams */}
          <div className="card">
            <h3 style={{ marginBottom: '14px' }}>Your Exam Missions ({data.assignedExams.length})</h3>
            {data.assignedExams.length === 0 ? (
              <p style={{ color: '#64748b' }}>No exams assigned yet.</p>
            ) : (
              data.assignedExams.map((exam) => {
                const isDone = submittedExamIds.has(exam._id);
                const startsAt = new Date(exam.scheduledTime);
                const isUpcoming = new Date() < startsAt;

                return (
                  <div
                    key={exam._id}
                    className="card-hover"
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      marginBottom: '12px',
                      background: '#fafafa'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <span className="badge badge-primary" style={{ marginBottom: '6px' }}>{exam.subject}</span>{' '}
                        <span className="badge badge-warning">{exam.difficulty}</span>
                        <h4 style={{ fontSize: '16px' }}>{exam.title}</h4>
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={14} /> {exam.durationMinutes}m
                      </span>
                    </div>

                    <p style={{ fontSize: '12px', color: '#64748b', margin: '8px 0 12px' }}>
                      Scheduled: {startsAt.toLocaleString()}
                    </p>

                    {isDone ? (
                      <span className="badge badge-success">
                        <CheckCircle size={14} /> Mission Completed
                      </span>
                    ) : isUpcoming ? (
                      <span className="badge badge-warning">Starts Soon</span>
                    ) : (
                      <button className="btn btn-primary" onClick={() => navigate(`/exam/${exam._id}`)}>
                        <Play size={15} /> Start Exam Now
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Given Exams, Numbers & Review */}
          <div className="card">
            <h3 style={{ marginBottom: '14px' }}>Given Exams & Scorecards ({data.submissions.length})</h3>
            {data.submissions.length === 0 ? (
              <p style={{ color: '#64748b' }}>Your completed exam marks and answer reviews will appear here.</p>
            ) : (
              data.submissions.map((sub) => {
                const pct = sub.maxPossibleScore ? Math.round((sub.totalScore / sub.maxPossibleScore) * 100) : 0;
                return (
                  <div
                    key={sub._id}
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      marginBottom: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4>{sub.exam?.title}</h4>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          +{sub.xpEarned} XP Earned
                        </span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '18px', fontWeight: 800, color: '#4f46e5' }}>
                          {sub.totalScore} / {sub.maxPossibleScore} ({pct}%)
                        </div>
                        {sub.hasCq && !sub.isCqGraded && (
                          <span className="badge badge-warning">CQ Pending Teacher Review</span>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        {sub.weakTopics.length > 0 ? (
                          sub.weakTopics.map((t, i) => (
                            <span key={i} className="badge badge-danger" style={{ marginRight: '4px' }}>
                              Weak: {t}
                            </span>
                          ))
                        ) : (
                          <span className="badge badge-success">Strong Performance</span>
                        )}
                      </div>

                      <button
                        className="btn btn-outline"
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        onClick={() => setSelectedReview(sub)}
                      >
                        <Eye size={14} /> Review Answers
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Answer Key & Teacher Feedback Modal */}
      {selectedReview && (
        <div className="modal-backdrop" onClick={() => setSelectedReview(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3>{selectedReview.exam?.title} — Answer Review</h3>
                <p style={{ fontSize: '13px', color: '#64748b' }}>
                  Total Marks: {selectedReview.totalScore} / {selectedReview.maxPossibleScore}
                </p>
              </div>
              <button className="btn btn-outline" onClick={() => setSelectedReview(null)}>
                <X size={18} />
              </button>
            </div>

            {selectedReview.answers.map((ans, idx) => (
              <div
                key={idx}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  marginBottom: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <strong>
                    Q{idx + 1} [{ans.type}] • {ans.topic}
                  </strong>
                  <span className={`badge ${ans.marksObtained === ans.maxMarks ? 'badge-success' : 'badge-warning'}`}>
                    {ans.marksObtained} / {ans.maxMarks} Marks
                  </span>
                </div>
                <p style={{ marginBottom: '8px' }}>{ans.questionText}</p>

                {ans.type === 'MCQ' ? (
                  <div style={{ fontSize: '13px' }}>
                    <p>
                      Your Choice:{' '}
                      <strong>
                        {ans.selectedOption !== undefined && ans.options?.[ans.selectedOption]
                          ? ans.options[ans.selectedOption]
                          : 'Unanswered'}
                      </strong>
                    </p>
                    <p style={{ color: '#059669' }}>
                      Correct Answer: <strong>{ans.options?.[ans.correctOptionIndex]}</strong>
                    </p>
                  </div>
                ) : (
                  <div style={{ fontSize: '13px' }}>
                    <p style={{ background: 'white', padding: '8px', borderRadius: '8px', marginBottom: '6px' }}>
                      <strong>Your Written Answer:</strong> {ans.writtenAnswer || '(Blank)'}
                    </p>
                    {ans.teacherFeedback && (
                      <p style={{ color: '#4f46e5', fontWeight: 600 }}>
                        Teacher Note: {ans.teacherFeedback}
                      </p>
                    )}
                  </div>
                )}

                {ans.explanation && (
                  <p style={{ fontSize: '12px', color: '#475569', marginTop: '6px' }}>
                    <em>Explanation: {ans.explanation}</em>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
