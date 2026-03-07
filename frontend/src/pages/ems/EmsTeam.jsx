import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { emsApi } from '../../api';
import toast from 'react-hot-toast';

export default function EmsTeam() {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'manager' });
  const [submitting, setSubmitting] = useState(false);

  const fetchTeam = async () => {
    try {
      const res = await emsApi.get('/auth/team');
      setTeam(res.data.team);
    } catch { toast.error('Failed to load team'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    setLoading(true);
    fetchTeam();
  }, []);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await emsApi.post('/auth/team', form);
      toast.success('Team member added!');
      setIsModalOpen(false);
      setForm({ name: '', email: '', password: '', role: 'manager' });
      fetchTeam();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  };

  const removeMember = async (id) => {
    if (!confirm('Remove this team member? they will lose all access immediately.')) return;
    try {
      await emsApi.delete(`/auth/team/${id}`);
      toast.success('Member removed');
      fetchTeam();
    } catch { toast.error('Failed to remove member'); }
  };

  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Management Team</h1>
          <p className="text-muted">Manage your team members and their access roles.</p>
        </div>
        <button className="btn btn-primary-ems" onClick={() => setIsModalOpen(true)}>+ Add Team Member</button>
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
                  <td colSpan="5" className="text-center text-muted" style={{ padding: '3rem' }}>No team members assigned yet.</td>
                </tr>
              ) : (
                team.map(member => (
                  <tr key={member._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div className="user-avatar" style={{ background: 'var(--ems-gradient)', width: '32px', height: '32px', fontSize: '0.8rem' }}>
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{member.name}</span>
                      </div>
                    </td>
                    <td className="text-muted">{member.email}</td>
                    <td><span className={`badge badge-${member.role === 'manager' ? 'purple' : 'gray'}`} style={{ textTransform: 'capitalize' }}>{member.role}</span></td>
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
              <h2 className="modal-title">Add Team Member</h2>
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
                  minlength="6"
                  value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})}
                  placeholder="Min 6 characters"
                />
              </div>
              <div className="form-group">
                <label className="form-label text-center">Role</label>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <label style={{ width: '100%', cursor: 'default' }}>
                    <div className="glass-card active" style={{ 
                      padding: '1.25rem', 
                      textAlign: 'center', 
                      border: '2px solid var(--ems-primary)',
                      background: 'rgba(99, 102, 241, 0.1)',
                      boxShadow: '0 0 15px var(--ems-glow)'
                    }}>
                       <b style={{ color: 'var(--ems-primary)', fontSize: '1.1rem' }}>Manager</b>
                       <div className="text-xs text-muted" style={{ marginTop: '0.4rem' }}>Full access to organization events</div>
                    </div>
                  </label>
                </div>
              </div>

              <button type="submit" className="btn btn-primary-ems btn-full" disabled={submitting} style={{ marginTop: '1rem' }}>
                {submitting ? 'Creating Account...' : 'Add Team Member'}
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
