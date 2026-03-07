import { useState, useRef } from 'react';
import { useEmsAuth } from '../../context/EmsAuthContext';
import { emsApi, BASE_URL } from '../../api';
import toast from 'react-hot-toast';

export default function EmsSettings() {
  const { user, setUser } = useEmsAuth();
  const [form, setForm] = useState({ name: user?.name || '', organizationName: user?.organizationName || '' });
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(user?.logo ? `${BASE_URL}${user.logo}` : null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) return toast.error('Max 5MB');
      setLogo(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);

    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('organizationName', form.organizationName);
    if (logo) formData.append('logo', logo);

    try {
      const res = await emsApi.put('/auth/profile', formData);
      setUser(res.data.user);
      toast.success('Profile updated! ✨');
    } catch (err) { 
      toast.error(err.response?.data?.message || 'Error updating profile'); 
    } finally { 
      setSaving(false); 
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">⚙️ Settings</h1>
          <p className="page-subtitle">Manage your EMS profile and branding</p>
        </div>
      </div>

      <div style={{ maxWidth: 500 }}>
        <div className="glass-card" style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem' }}>Branding & Profile</h3>
          <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div 
              className="logo-upload-container" 
              onClick={() => fileInputRef.current.click()}
              style={{ margin: '0 0 1rem 0', padding: '1rem' }}
            >
              <div className="logo-preview-wrapper" style={{ width: '60px', height: '60px' }}>
                {preview ? (
                  <img src={preview} alt="Logo" className="logo-preview-img" />
                ) : (
                  <span style={{ fontSize: '1.5rem' }}>🖼️</span>
                )}
              </div>
              <div className="logo-upload-hint">
                <strong>Change Logo</strong>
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
              <input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Organization Name</label>
              <input className="form-input" value={form.organizationName} onChange={e => setForm({...form, organizationName: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" value={user?.email} disabled style={{ opacity: 0.6 }} />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <input className="form-input" value={user?.role} disabled style={{ opacity: 0.6 }} />
            </div>
            
            <button type="submit" className="btn btn-primary-ems btn-full" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
