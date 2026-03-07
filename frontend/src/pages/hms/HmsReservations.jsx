import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { hmsApi } from '../../api';
import { useHmsSocket } from '../../context/HmsSocketContext';
import toast from 'react-hot-toast';

const STATUS_COLOR = { pending: 'warning', confirmed: 'success', 'checked-in': 'info', 'checked-out': 'gray', cancelled: 'danger' };

export default function HmsReservations() {
  const [reservations, setReservations] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ 
    guestName: '', guestEmail: '', guestPhone: '', 
    guestNationality: '', guestIdType: 'national_id', guestIdNumber: '', guestAddress: '',
    roomId: '', checkIn: '', checkOut: '', adults: 1, children: 0, notes: '',
    paymentMode: 'cash', paymentStatus: 'pending', roomType: ''
  });
  const navigate = useNavigate();

  const fetch = async () => {
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const [rRes, roomRes] = await Promise.all([
        hmsApi.get('/reservations', { params }),
        hmsApi.get('/rooms', { params: { status: 'available' } }),
      ]);
      setReservations(rRes.data.reservations);
      
      // Only set rooms if we don't have form dates dictating availability
      if (!form.checkIn || !form.checkOut) {
        setRooms(roomRes.data.rooms);
      }
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  // Fetch available rooms specifically for the selected date range and type
  useEffect(() => {
    if (form.checkIn && form.checkOut) {
      const fetchAvailableRooms = async () => {
        try {
          const fetchParams = { 
            checkIn: form.checkIn, 
            checkOut: form.checkOut 
          };
          if (form.roomType) fetchParams.type = form.roomType;
          
          const res = await hmsApi.get('/rooms', { params: fetchParams });
          setRooms(res.data.rooms);
          
          // Clear selected room if it no longer matches the newly fetched rooms
          if (form.roomId && !res.data.rooms.some(r => r._id === form.roomId)) {
            setForm(prev => ({ ...prev, roomId: '' }));
          }
        } catch {
          toast.error('Failed to check room availability');
        }
      };
      
      // Delay fetching slightly to avoid spamming the API while typing/spinning dates
      const delay = setTimeout(fetchAvailableRooms, 500);
      return () => clearTimeout(delay);
    }
  }, [form.checkIn, form.checkOut, form.roomType]);

  useEffect(() => { fetch(); }, [statusFilter]);

  // Socket listener for real-time updates
  const socket = useHmsSocket();
  useEffect(() => {
    if (!socket) return;
    const handleSync = () => {
      console.log('🔄 Data mutated, refreshing reservations...');
      fetch();
    };
    socket.on('hms_sync', handleSync);
    return () => socket.off('hms_sync', handleSync);
  }, [socket, statusFilter]);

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
        <button className="btn btn-primary-hms" onClick={() => { setForm({ 
            guestName: '', guestEmail: '', guestPhone: '', 
            guestNationality: '', guestIdType: 'national_id', guestIdNumber: '', guestAddress: '',
            roomId: '', checkIn: '', checkOut: '', adults: 1, children: 0, notes: '',
            paymentMode: 'cash', paymentStatus: 'pending', roomType: ''
          }); setShowModal(true); }}>+ New Booking</button>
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
                    <td className="text-muted">{new Date(r.checkIn).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td className="text-muted">{new Date(r.checkOut).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}</td>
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

      {showModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: '650px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Reservation</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={createReservation} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--hms-primary)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>👤 Guest Information</h3>
                <div className="grid-2">
                  <div className="form-group"><label className="form-label">Full Name *</label><input className="form-input" required value={form.guestName} onChange={e => setForm({...form, guestName: e.target.value})} /></div>
                  <div className="form-group"><label className="form-label">Phone *</label><input className="form-input" required value={form.guestPhone} onChange={e => setForm({...form, guestPhone: e.target.value})} /></div>
                </div>
                <div className="form-group mt-1"><label className="form-label">Email *</label><input className="form-input" type="email" required value={form.guestEmail} onChange={e => setForm({...form, guestEmail: e.target.value})} /></div>
                <div className="grid-2 mt-1">
                    <div className="form-group"><label className="form-label">Nationality</label><input className="form-input" value={form.guestNationality} onChange={e => setForm({...form, guestNationality: e.target.value})} /></div>
                    <div className="form-group"><label className="form-label">ID Type</label>
                        <select className="form-input" value={form.guestIdType} onChange={e => setForm({...form, guestIdType: e.target.value})}>
                            <option value="national_id">National ID</option>
                            <option value="passport">Passport</option>
                            <option value="drivers_license">Driver's License</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                </div>
                <div className="grid-2 mt-1">
                    <div className="form-group"><label className="form-label">ID Number</label><input className="form-input" value={form.guestIdNumber} onChange={e => setForm({...form, guestIdNumber: e.target.value})} /></div>
                    <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.guestAddress} onChange={e => setForm({...form, guestAddress: e.target.value})} /></div>
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--hms-primary)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>🛏️ Booking Details</h3>
                <div className="grid-2 mt-1">
                  <div className="form-group"><label className="form-label">Check In *</label><input className="form-input" type="datetime-local" required value={form.checkIn} onChange={e => { setForm({...form, checkIn: e.target.value, roomId: ''}); }} /></div>
                  <div className="form-group"><label className="form-label">Check Out *</label><input className="form-input" type="datetime-local" required value={form.checkOut} onChange={e => { setForm({...form, checkOut: e.target.value, roomId: ''}); }} /></div>
                </div>
                <div className="grid-2 mt-1">
                  <div className="form-group">
                    <label className="form-label">Filter Room Type</label>
                    <select className="form-input" value={form.roomType} onChange={e => setForm({...form, roomType: e.target.value})}>
                      <option value="">Any Type</option>
                      <option value="single">Single</option>
                      <option value="double">Double</option>
                      <option value="twin">Twin</option>
                      <option value="suite">Suite</option>
                      <option value="deluxe">Deluxe</option>
                      <option value="penthouse">Penthouse</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Select Room *</label>
                    <select className="form-input" required value={form.roomId} onChange={e => setForm({...form, roomId: e.target.value})} disabled={!form.checkIn || !form.checkOut}>
                      <option value="">{rooms.length === 0 ? 'No rooms available for dates...' : form.checkIn && form.checkOut ? 'Select available room...' : 'Select Dates First...'}</option>
                      {rooms.map(r => <option key={r._id} value={r._id}>#{r.roomNumber} - {r.type} (₹{r.pricePerNight}/night)</option>)}
                    </select>
                    {rooms.length > 0 && form.checkIn && form.checkOut && (
                      <p className="text-xs mt-1" style={{ color: 'var(--success)' }}>{rooms.length} room(s) available.</p>
                    )}
                  </div>
                </div>
                <div className="grid-2 mt-1">
                  <div className="form-group"><label className="form-label">Adults</label><input className="form-input" type="number" min={1} value={form.adults} onChange={e => setForm({...form, adults: e.target.value})} /></div>
                  <div className="form-group"><label className="form-label">Children</label><input className="form-input" type="number" min={0} value={form.children} onChange={e => setForm({...form, children: e.target.value})} /></div>
                </div>
                <div className="grid-2 mt-1">
                  <div className="form-group"><label className="form-label">Payment Mode</label>
                    <select className="form-input" value={form.paymentMode} onChange={e => setForm({...form, paymentMode: e.target.value})}>
                        <option value="cash">Cash</option>
                        <option value="card">Card</option>
                        <option value="upi">UPI</option>
                        <option value="online">Online</option>
                        <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Payment Status</label>
                    <select className="form-input" value={form.paymentStatus} onChange={e => setForm({...form, paymentStatus: e.target.value})}>
                        <option value="pending">Pending / Unpaid</option>
                        <option value="paid">Fully Paid</option>
                        <option value="partially_paid">Partially Paid</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-group"><label className="form-label">Notes / Special Requests</label><textarea className="form-input" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
              
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-hms btn-full">Create Reservation</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
