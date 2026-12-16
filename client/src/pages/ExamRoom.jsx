import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, Flag, Send, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import API from '../api';

export default function ExamRoom() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const startTimeRef = useRef(Date.now());
  const submittedRef = useRef(false);

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const { data } = await API.get(`/student/exam/${examId}`);
        setExam(data);
        setTimeLeft(data.durationMinutes * 60);
        startTimeRef.current = Date.now();
      } catch (err) {
        alert(err.response?.data?.message || 'Cannot access exam');
        navigate('/student');
      }
    };
    fetchExam();
  }, [examId, navigate]);

  const handleSubmit = async (auto = false) => {
    if (!exam || submittedRef.current) return;
    if (!auto && !window.confirm('Submit your final exam answers now?')) return;

    submittedRef.current = true;
    const timeTakenSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);

    const formattedAnswers = exam.questions.map((q) => ({
      questionId: q._id,
      selectedOption: answers[q._id]?.selectedOption,
      writtenAnswer: answers[q._id]?.writtenAnswer || ''
    }));

    try {
      const { data } = await API.post(`/student/submit-exam/${examId}`, {
        answers: formattedAnswers,
        timeTakenSeconds
      });
      alert(`Exam Submitted! You earned +${data.xpEarned} XP!`);
      navigate('/student');
    } catch (err) {
      submittedRef.current = false;
      alert(err.response?.data?.message || 'Submission error');
    }
  };

  useEffect(() => {
    if (!exam) return;
    if (timeLeft <= 0) {
      handleSubmit(true);
      return;
    }
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, exam]);

  if (!exam) return <div className="container">Loading exam arena...</div>;

  const currentQ = exam.questions[currentIdx];
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const isLowTime = timeLeft < 60;

  const answeredCount = exam.questions.filter((q) => {
    const a = answers[q._id];
    return q.type === 'MCQ' ? a?.selectedOption !== undefined : Boolean(a?.writtenAnswer?.trim());
  }).length;

  const toggleFlag = (qId) => {
    setFlagged((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  return (
    <div>
      {/* Sticky Exam Arena Header */}
      <div className="navbar">
        <div className="brand-logo">
          <Sparkles size={20} color="#f59e0b" />
          <span>{exam.title}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#c7d2fe' }}>
            Answered: {answeredCount} / {exam.questions.length}
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: isLowTime ? '#dc2626' : '#f59e0b',
              color: 'white',
              padding: '7px 14px',
              borderRadius: '10px',
              fontWeight: 800
            }}
          >
            <Clock size={16} />
            {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
          </div>
        </div>
      </div>

      <div className="container" style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '20px' }}>
        {/* Main Question Card */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span className="badge badge-primary">
                Question {currentIdx + 1} of {exam.questions.length}
              </span>
              <span className="badge badge-warning">{currentQ.type}</span>
              <span className="badge badge-success">Topic: {currentQ.topic}</span>
            </div>

            <button
              type="button"
              className="btn btn-outline"
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                borderColor: flagged[currentQ._id] ? '#f59e0b' : undefined,
                color: flagged[currentQ._id] ? '#b45309' : undefined
              }}
              onClick={() => toggleFlag(currentQ._id)}
            >
              <Flag size={14} /> {flagged[currentQ._id] ? 'Flagged for Review' : 'Flag Question'}
            </button>
          </div>

          <h3 style={{ fontSize: '19px', marginBottom: '18px', lineHeight: 1.5 }}>
            {currentQ.questionText}{' '}
            <span style={{ fontSize: '14px', color: '#64748b' }}>({currentQ.marks} Marks)</span>
          </h3>

          {currentQ.type === 'MCQ' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {currentQ.options.map((opt, optIdx) => {
                const selected = answers[currentQ._id]?.selectedOption === optIdx;
                return (
                  <div
                    key={optIdx}
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        [currentQ._id]: { ...answers[currentQ._id], selectedOption: optIdx }
                      })
                    }
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: `2px solid ${selected ? '#4f46e5' : '#e2e8f0'}`,
                      background: selected ? '#eef2ff' : '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      fontWeight: selected ? 700 : 500
                    }}
                  >
                    <span
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: selected ? '#4f46e5' : '#f1f5f9',
                        color: selected ? 'white' : '#475569',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13px',
                        fontWeight: 800
                      }}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{opt}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div>
              <label>Your Written Answer (Creative / Descriptive):</label>
              <textarea
                rows="6"
                placeholder="Type a clear, well-structured explanation..."
                value={answers[currentQ._id]?.writtenAnswer || ''}
                onChange={(e) =>
                  setAnswers({
                    ...answers,
                    [currentQ._id]: { ...answers[currentQ._id], writtenAnswer: e.target.value }
                  })
                }
              />
              <small style={{ color: '#64748b' }}>
                Character count: {(answers[currentQ._id]?.writtenAnswer || '').length}
              </small>
            </div>
          )}

          {/* Previous / Next Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
            <button
              type="button"
              className="btn btn-outline"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => i - 1)}
            >
              <ChevronLeft size={16} /> Previous
            </button>

            {currentIdx < exam.questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCurrentIdx((i) => i + 1)}
              >
                Next Question <ChevronRight size={16} />
              </button>
            ) : (
              <button type="button" className="btn btn-success" onClick={() => handleSubmit(false)}>
                <Send size={16} /> Submit Exam
              </button>
            )}
          </div>
        </div>

        {/* Right Side Question Navigator Palette */}
        <div className="card" style={{ height: 'fit-content' }}>
          <h4 style={{ marginBottom: '12px' }}>Question Navigator</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '16px' }}>
            {exam.questions.map((q, idx) => {
              const a = answers[q._id];
              const isAnswered = q.type === 'MCQ' ? a?.selectedOption !== undefined : Boolean(a?.writtenAnswer?.trim());
              const isFlag = flagged[q._id];
              const isCurrent = idx === currentIdx;

              let bg = '#f1f5f9';
              let color = '#334155';
              if (isAnswered) {
                bg = '#d1fae5';
                color = '#065f46';
              }
              if (isFlag) {
                bg = '#fef3c7';
                color = '#92400e';
              }

              return (
                <button
                  key={q._id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  style={{
                    padding: '10px 0',
                    borderRadius: '8px',
                    border: isCurrent ? '2px solid #4f46e5' : '1px solid #cbd5e1',
                    background: bg,
                    color,
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
            <div>🟩 Answered &nbsp; 🟨 Flagged &nbsp; ⬜ Unanswered</div>
          </div>

          <button
            type="button"
            className="btn btn-success"
            style={{ width: '100%' }}
            onClick={() => handleSubmit(false)}
          >
            <Send size={16} /> Finish & Submit
          </button>
        </div>
      </div>
    </div>
  );
}
