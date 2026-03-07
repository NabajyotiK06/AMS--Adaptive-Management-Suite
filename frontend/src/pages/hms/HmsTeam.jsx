import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { hmsApi } from '../../api';
import toast from 'react-hot-toast';

export default function HmsTeam() {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'receptionist' });
  const [submitting, setSubmitting] = useState(false);

  const fetchTeam = async () => {
    try {
      const res = await hmsApi.get('/auth/team');
      setTeam(res.data.team);
    } catch { 
      toast.error('Failed to load team'); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hmsApi.post('/auth/team', form);
      toast.success('Staff member added!');
      setIsModalOpen(false);
      setForm({ name: '', email: '', password: '', role: 'receptionist' });
      fetchTeam();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add staff member');
    } finally {
      setSubmitting(false);
    }
  };

  const removeMember = async (id) => {
    if (!confirm('Remove this staff member? They will lose all access immediately.')) return;
    try {
      await hmsApi.delete(`/auth/team/${id}`);
      toast.success('Staff member removed');
      fetchTeam();
    } catch { 
      toast.error('Failed to remove staff member'); 
    }
  };

  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Staff Management</h1>
          <p className="text-muted">Manage your hotel staff and their access roles.</p>
        </div>
        <button className="btn btn-primary-hms" onClick={() => setIsModalOpen(true)}>+ Add Staff Member</button>
      </div>

      <div className="glass-card" style={{ marginTop: '2rem' }}>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {team.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center text-muted" style={{ padding: '3rem' }}>No staff members added yet.</td>
                </tr>
              ) : (
                team.map(member => (
                  <tr key={member._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div className="user-avatar" style={{ background: 'var(--hms-gradient)', width: '32px', height: '32px', fontSize: '0.8rem' }}>
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{member.name}</span>
                      </div>
                    </td>
                    <td className="text-muted">{member.email}</td>
                    <td><span className={`badge badge-${member.role === 'staff' ? 'purple' : 'teal'}`} style={{ textTransform: 'capitalize' }}>{member.role}</span></td>
                    <td className="text-muted">{new Date(member.createdAt).toLocaleDateString()}</td>
                    <td className="text-right">
                      <button className="btn btn-sm" onClick={() => removeMember(member._id)} style={{ color: 'var(--danger)', background: 'none', border: 'none' }}>🗑️</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && createPortal(
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Staff Member</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setIsModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleAddMember} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  className="form-input" 
                  required 
                  value={form.name}
                  onChange={e => setForm({...form, name: e.target.value})}
                  placeholder="e.g. Nav"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  className="form-input" 
                  type="email" 
                  required 
                  value={form.email}
                  onChange={e => setForm({...form, email: e.target.value})}
                  placeholder="nav@gmail.com"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  className="form-input" 
                  type="password" 
                  required 
                  minLength="6"
                  value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})}
                  placeholder="Min 6 characters"
                />
              </div>
              <div className="form-group">
                <label className="form-label text-center">Role</label>
                <select 
                  className="form-input" 
                  value={form.role} 
                  onChange={e => setForm({...form, role: e.target.value})}
                >
                  <option value="receptionist">Receptionist</option>
                  <option value="staff">Staff</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary-hms btn-full" disabled={submitting} style={{ marginTop: '1rem' }}>
                {submitting ? 'Creating Account...' : 'Add Staff Member'}
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
