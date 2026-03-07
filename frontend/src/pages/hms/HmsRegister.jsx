import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useHmsAuth } from '../../context/HmsAuthContext';
import toast from 'react-hot-toast';

export default function HmsRegister() {
  const [form, setForm] = useState({ name: '', email: '', password: '', hotelName: '' });
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register } = useHmsAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        return toast.error('Logo must be less than 5MB');
      }
      setLogo(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('email', form.email);
    formData.append('password', form.password);
    formData.append('hotelName', form.hotelName);
    if (logo) {
      formData.append('logo', logo);
    }

    try {
      await register(formData);
      toast.success('HMS account created! Welcome 🏨');
      navigate('/hms/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card fade-in">
          <div className="auth-logo">
            <div className="logo-icon">🏨</div>
            <div className="logo-name" style={{ background: 'var(--hms-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Hotel Management</div>
            <div className="logo-sub">Create your free HMS account</div>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="logo-upload-container hms" onClick={() => fileInputRef.current.click()}>
              <div className="logo-preview-wrapper">
                {preview ? (
                  <img src={preview} alt="Logo preview" className="logo-preview-img" />
                ) : (
                  <span style={{ fontSize: '2rem' }}>🖼️</span>
                )}
              </div>
              <div className="logo-upload-hint">
                <strong>Upload Hotel Logo</strong><br />
                PNG, JPG or WebP (Max 5MB)
              </div>
              <input 
                type="file" 
                className="hidden-file-input" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Your Name</label>
              <input className="form-input hms-focus" type="text" placeholder="Jane Smith" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Hotel Name</label>
              <input className="form-input hms-focus" type="text" placeholder="e.g. Grand Horizon Hotel" value={form.hotelName} onChange={e => setForm({ ...form, hotelName: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input hms-focus" type="email" placeholder="you@hotel.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input hms-focus" type="password" placeholder="Min. 6 characters" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={6} />
            </div>
            <button type="submit" className="btn btn-primary-hms btn-full btn-lg" disabled={loading}>
              {loading ? 'Creating account...' : '🏨 Create HMS Account'}
            </button>
          </form>
          <div className="auth-switch">
            Already have an HMS account? <Link to="/hms/login" className="hms">Sign in</Link>
          </div>
          <div className="auth-switch" style={{ marginTop: '0.5rem' }}>
            <Link to="/" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>← Back to Hub</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
