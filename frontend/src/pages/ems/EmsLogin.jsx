import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEmsAuth } from '../../context/EmsAuthContext';
import toast from 'react-hot-toast';

export default function EmsLogin() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useEmsAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form);
      toast.success('Welcome back to EMS!');
      navigate('/ems/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card fade-in">
          <div className="auth-logo">
            <div className="logo-icon">🎪</div>
            <div className="logo-name" style={{ background: 'var(--ems-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Event Management</div>
            <div className="logo-sub">Sign in to your EMS account</div>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>
            <button type="submit" className="btn btn-primary-ems btn-full btn-lg" disabled={loading}>
              {loading ? 'Signing in...' : '→ Sign In to EMS'}
            </button>
          </form>
          <div className="auth-switch">
            Don't have an EMS account? <Link to="/ems/register">Register here</Link>
          </div>
          <div className="auth-switch" style={{ marginTop: '0.5rem' }}>
            <Link to="/" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>← Back to Hub</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
