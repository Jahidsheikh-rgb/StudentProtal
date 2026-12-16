import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, GraduationCap, ShieldCheck, ArrowRight } from 'lucide-react';
import API from '../api';

export default function Login() {
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const expired = searchParams.get('expired');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await API.post('/auth/login', { studentId, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate(data.user.role === 'admin' ? '/admin' : '/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to connect to server. Check backend.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (id, pass) => {
    setStudentId(id);
    setPassword(pass);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #4f46e5 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div style={{ width: '100%', maxWidth: '440px' }}>
        <div style={{ textAlign: 'center', color: 'white', marginBottom: '24px' }}>
          <div
            style={{
              width: '58px',
              height: '58px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #f59e0b, #f97316)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px',
              boxShadow: '0 10px 25px rgba(245, 158, 11, 0.35)'
            }}
          >
            <Sparkles size={30} color="white" />
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.5px' }}>ScholarQuest</h1>
          <p style={{ color: '#c7d2fe', fontSize: '14px', marginTop: '4px' }}>
            Interactive School Exam & Topic Mastery Portal
          </p>
        </div>

        <div className="card" style={{ padding: '30px', borderRadius: '20px' }}>
          {expired && (
            <div className="badge badge-warning" style={{ width: '100%', marginBottom: '14px', padding: '10px' }}>
              Your session expired. Please log in again.
            </div>
          )}

          {error && (
            <div
              style={{
                background: '#fee2e2',
                color: '#b91c1c',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: 600,
                marginBottom: '14px'
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <label>Student ID / Admin ID</label>
            <input
              type="text"
              placeholder="e.g., STD-101 or ADMIN-01"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your assigned password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '12px', fontSize: '15px', marginTop: '4px' }}
            >
              {loading ? 'Signing in...' : 'Enter Portal'} <ArrowRight size={18} />
            </button>
          </form>

          <div style={{ marginTop: '22px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px', fontWeight: 600 }}>
              Quick Demo Autofill (after running npm run seed):
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1, fontSize: '12px', padding: '8px' }}
                onClick={() => quickFill('ADMIN-01', 'admin123')}
              >
                <ShieldCheck size={15} color="#4f46e5" /> Admin Demo
              </button>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1, fontSize: '12px', padding: '8px' }}
                onClick={() => quickFill('STD-101', 'pass123')}
              >
                <GraduationCap size={15} color="#10b981" /> Student Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
