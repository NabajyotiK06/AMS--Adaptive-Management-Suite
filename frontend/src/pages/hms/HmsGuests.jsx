import { useEffect, useState } from 'react';
import { hmsApi } from '../../api';
import toast from 'react-hot-toast';

export default function HmsGuests() {
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editGuest, setEditGuest] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', idType: 'national_id', idNumber: '', address: '', nationality: '', notes: '' });

  const fetch = async () => {
    try {
      const res = await hmsApi.get('/guests', { params: search ? { search } : {} });
      setGuests(res.data.guests);
    } catch { toast.error('Failed to load guests'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [search]);

  const openCreate = () => { setEditGuest(null); setForm({ name: '', email: '', phone: '', idType: 'national_id', idNumber: '', address: '', nationality: '', notes: '' }); setShowModal(true); };
  const openEdit = (g) => { setEditGuest(g); setForm({ ...g }); setShowModal(true); };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editGuest) { await hmsApi.put(`/guests/${editGuest._id}`, form); toast.success('Guest updated!'); }
      else { await hmsApi.post('/guests', form); toast.success('Guest added!'); }
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const del = async (id) => { if (!confirm('Delete guest?')) return; await hmsApi.delete(`/guests/${id}`); toast.success('Deleted'); fetch(); };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">👤 Guests</h1><p className="page-subtitle">Manage your guest directory</p></div>
        <button className="btn btn-primary-hms" onClick={openCreate}>+ Add Guest</button>
      </div>

      <div className="search-bar mb-2" style={{ maxWidth: 400 }}>
        <span className="search-icon">🔍</span>
        <input className="form-input" placeholder="Search guests..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.5rem' }} />
      </div>

      {loading ? <div className="loading-center"><div className="spinner hms"></div></div> :
        guests.length === 0 ? <div className="empty-state"><div className="empty-icon">👤</div><h3>No guests yet</h3><button className="btn btn-primary-hms mt-2" onClick={openCreate}>Add First Guest</button></div> :
          <div className="table-container">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Nationality</th><th>ID Type</th><th>Stays</th><th>Actions</th></tr></thead>
              <tbody>
                {guests.map(g => (
                  <tr key={g._id}>
                    <td style={{ fontWeight: 600 }}>{g.name}</td>
                    <td className="text-muted">{g.email}</td>
                    <td>{g.phone}</td>
                    <td className="text-muted">{g.nationality || '—'}</td>
                    <td><span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{g.idType.replace('_', ' ')}</span></td>
                    <td style={{ color: 'var(--hms-primary)', fontWeight: 600 }}>{g.totalStays}</td>
                    <td className="flex gap-1"><button className="btn btn-secondary btn-sm" onClick={() => openEdit(g)}>Edit</button><button className="btn btn-sm" style={{ color: 'var(--danger)', background: 'none', border: '1px solid var(--border)' }} onClick={() => del(g._id)}>Del</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editGuest ? 'Edit Guest' : 'Add Guest'}</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Phone *</label><input className="form-input" required value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Email *</label><input className="form-input" type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Nationality</label><input className="form-input" value={form.nationality} onChange={e => setForm({...form, nationality: e.target.value})} placeholder="Indian" /></div>
                <div className="form-group"><label className="form-label">ID Type</label>
                  <select className="form-input" value={form.idType} onChange={e => setForm({...form, idType: e.target.value})}>
                    <option value="national_id">National ID</option>
                    <option value="passport">Passport</option>
                    <option value="drivers_license">Driver's License</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="form-group"><label className="form-label">ID Number</label><input className="form-input" value={form.idNumber} onChange={e => setForm({...form, idNumber: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address} onChange={e => setForm({...form, address: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-hms btn-full">{editGuest ? 'Update' : 'Add'} Guest</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
