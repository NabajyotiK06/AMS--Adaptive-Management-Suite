import { useEffect, useState } from 'react';
import { hmsApi } from '../../api';
import toast from 'react-hot-toast';

const STATUS_COLOR = { pending: 'warning', confirmed: 'success', 'checked-in': 'info', 'checked-out': 'gray', cancelled: 'danger' };

export default function HmsReservations() {
  const [reservations, setReservations] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ guestId: '', roomId: '', checkIn: '', checkOut: '', adults: 1, children: 0, notes: '' });

  const fetch = async () => {
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const [rRes, roomRes, guestRes] = await Promise.all([
        hmsApi.get('/reservations', { params }),
        hmsApi.get('/rooms', { params: { status: 'available' } }),
        hmsApi.get('/guests'),
      ]);
      setReservations(rRes.data.reservations);
      setRooms(roomRes.data.rooms);
      setGuests(guestRes.data.guests);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const createReservation = async (e) => {
    e.preventDefault();
    try {
      await hmsApi.post('/reservations', form);
      toast.success('Reservation created!');
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const checkIn = async (id) => { try { await hmsApi.patch(`/reservations/${id}/checkin`); toast.success('Checked in!'); fetch(); } catch (err) { toast.error(err.response?.data?.message); } };
  const checkOut = async (id) => { try { await hmsApi.patch(`/reservations/${id}/checkout`); toast.success('Checked out!'); fetch(); } catch (err) { toast.error(err.response?.data?.message); } };
  const updateStatus = async (id, status) => {
    try {
      await hmsApi.patch(`/reservations/${id}/status`, { status });
      toast.success('Status updated');
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
  };
  const cancel = async (id) => { if (!confirm('Cancel this reservation?')) return; await hmsApi.put(`/reservations/${id}`, { status: 'cancelled' }); toast.success('Cancelled'); fetch(); };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">📅 Reservations</h1><p className="page-subtitle">Manage bookings and check-ins</p></div>
        <button className="btn btn-primary-hms" onClick={() => { setForm({ guestId: '', roomId: '', checkIn: '', checkOut: '', adults: 1, children: 0, notes: '' }); setShowModal(true); }}>+ New Booking</button>
      </div>

      <div className="flex gap-1 mb-2" style={{ flexWrap: 'wrap' }}>
        {['', 'pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled'].map(s => (
          <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary-hms' : 'btn-secondary'}`} onClick={() => setStatusFilter(s)} style={{ textTransform: 'capitalize' }}>{s || 'All'}</button>
        ))}
      </div>

      {loading ? <div className="loading-center"><div className="spinner hms"></div></div> :
        reservations.length === 0 ? <div className="empty-state"><div className="empty-icon">📅</div><h3>No reservations found</h3><button className="btn btn-primary-hms mt-2" onClick={() => setShowModal(true)}>Create First Booking</button></div> :
          <div className="table-container">
            <table>
              <thead><tr><th>Guest</th><th>Room</th><th>Check In</th><th>Check Out</th><th>Nights</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {reservations.map(r => (
                  <tr key={r._id}>
                    <td><div style={{ fontWeight: 600 }}>{r.guestId?.name}</div><div className="text-muted text-xs">{r.guestId?.email}</div></td>
                    <td><span style={{ fontWeight: 700 }}>#{r.roomId?.roomNumber}</span><div className="text-muted text-xs" style={{ textTransform: 'capitalize' }}>{r.roomId?.type}</div></td>
                    <td className="text-muted">{new Date(r.checkIn).toLocaleDateString()}</td>
                    <td className="text-muted">{new Date(r.checkOut).toLocaleDateString()}</td>
                    <td>{r.totalNights}</td>
                    <td style={{ color: 'var(--hms-primary)', fontWeight: 600 }}>₹{r.totalAmount?.toLocaleString()}</td>
                    <td>
                      <select 
                        className={`form-input badge badge-${STATUS_COLOR[r.status]}`} 
                        style={{ padding: '0.25rem 0.5rem', border: 'none', cursor: 'pointer', width: 'auto', fontWeight: 600 }}
                        value={r.status}
                        onChange={(e) => updateStatus(r._id, e.target.value)}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="checked-in">Checked In</option>
                        <option value="checked-out">Checked Out</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td>
                      <div className="flex gap-1">
                        {r.status === 'confirmed' && <button className="btn btn-secondary btn-sm" onClick={() => checkIn(r._id)}>→ Check In</button>}
                        {r.status === 'checked-in' && <button className="btn btn-secondary btn-sm" onClick={() => checkOut(r._id)}>← Check Out</button>}
                        {['pending', 'confirmed'].includes(r.status) && <button className="btn btn-sm" style={{ color: 'var(--danger)', background: 'none', border: '1px solid var(--border)' }} onClick={() => cancel(r._id)}>🗑️</button>}
                      </div>
                    </td>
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
              <h2 className="modal-title">New Reservation</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={createReservation} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Guest *</label>
                <select className="form-input" required value={form.guestId} onChange={e => setForm({...form, guestId: e.target.value})}>
                  <option value="">Select guest...</option>
                  {guests.map(g => <option key={g._id} value={g._id}>{g.name} ({g.email})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Room *</label>
                <select className="form-input" required value={form.roomId} onChange={e => setForm({...form, roomId: e.target.value})}>
                  <option value="">Select available room...</option>
                  {rooms.map(r => <option key={r._id} value={r._id}>#{r.roomNumber} - {r.type} (₹{r.pricePerNight}/night)</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Check In *</label><input className="form-input" type="date" required value={form.checkIn} onChange={e => setForm({...form, checkIn: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Check Out *</label><input className="form-input" type="date" required value={form.checkOut} onChange={e => setForm({...form, checkOut: e.target.value})} /></div>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Adults</label><input className="form-input" type="number" min={1} value={form.adults} onChange={e => setForm({...form, adults: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Children</label><input className="form-input" type="number" min={0} value={form.children} onChange={e => setForm({...form, children: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Notes / Special Requests</label><textarea className="form-input" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-hms btn-full">Create Reservation</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
