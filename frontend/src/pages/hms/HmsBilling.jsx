import { useEffect, useState } from 'react';
import { hmsApi } from '../../api';
import toast from 'react-hot-toast';

const STATUS_COLOR = { pending: 'warning', partial: 'info', paid: 'success', refunded: 'gray' };

export default function HmsBilling() {
  const [billings, setBillings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [reservations, setReservations] = useState([]);
  const [form, setForm] = useState({ reservationId: '', roomCharges: 0, discount: 0, taxRate: 10, paymentMethod: 'cash', notes: '' });

  const fetch = async () => {
    try {
      const [bRes, rRes] = await Promise.all([hmsApi.get('/billing', { params: filter ? { paymentStatus: filter } : {} }), hmsApi.get('/reservations', { params: { status: 'checked-out' } })]);
      setBillings(bRes.data.billings);
      setReservations(rRes.data.reservations);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [filter]);

  const markPaid = async (id) => {
    await hmsApi.put(`/billing/${id}`, { paymentStatus: 'paid' });
    toast.success('Marked as paid!');
    fetch();
  };

  const createBill = async (e) => {
    e.preventDefault();
    try {
      await hmsApi.post('/billing', form);
      toast.success('Bill created!');
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">💰 Billing</h1><p className="page-subtitle">Manage invoices and payments</p></div>
        <button className="btn btn-primary-hms" onClick={() => { setForm({ reservationId: '', roomCharges: 0, discount: 0, taxRate: 10, paymentMethod: 'cash', notes: '' }); setShowModal(true); }}>+ Create Bill</button>
      </div>

      <div className="flex gap-1 mb-2">
        {['', 'pending', 'partial', 'paid', 'refunded'].map(s => (
          <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary-hms' : 'btn-secondary'}`} onClick={() => setFilter(s)} style={{ textTransform: 'capitalize' }}>{s || 'All'}</button>
        ))}
      </div>

      {loading ? <div className="loading-center"><div className="spinner hms"></div></div> :
        billings.length === 0 ? <div className="empty-state"><div className="empty-icon">💰</div><h3>No bills found</h3></div> :
          <div className="table-container">
            <table>
              <thead><tr><th>Guest</th><th>Room</th><th>Room Charges</th><th>Tax</th><th>Total</th><th>Amount Paid</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {billings.map(b => (
                  <tr key={b._id}>
                    <td style={{ fontWeight: 600 }}>{b.reservationId?.guestId?.name || '—'}</td>
                    <td>#{b.reservationId?.roomId?.roomNumber || '—'}</td>
                    <td>₹{b.roomCharges?.toLocaleString()}</td>
                    <td className="text-muted">₹{b.taxAmount?.toLocaleString()}</td>
                    <td style={{ color: 'var(--hms-primary)', fontWeight: 700 }}>₹{b.totalAmount?.toLocaleString()}</td>
                    <td style={{ color: 'var(--success)' }}>₹{b.amountPaid?.toLocaleString()}</td>
                    <td style={{ textTransform: 'capitalize' }}>{b.paymentMethod?.replace('_', ' ')}</td>
                    <td><span className={`badge badge-${STATUS_COLOR[b.paymentStatus]}`}>{b.paymentStatus}</span></td>
                    <td>{b.paymentStatus !== 'paid' && <button className="btn btn-secondary btn-sm" onClick={() => markPaid(b._id)}>Mark Paid</button>}</td>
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
              <h2 className="modal-title">Create Bill</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={createBill} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Reservation *</label>
                <select className="form-input" required value={form.reservationId} onChange={e => setForm({...form, reservationId: e.target.value})}>
                  <option value="">Select reservation...</option>
                  {reservations.map(r => <option key={r._id} value={r._id}>{r.guestId?.name} - Room #{r.roomId?.roomNumber} (₹{r.totalAmount})</option>)}
                </select>
              </div>
              <div className="grid-3">
                <div className="form-group"><label className="form-label">Room Charges (₹)</label><input className="form-input" type="number" required min={0} value={form.roomCharges} onChange={e => setForm({...form, roomCharges: Number(e.target.value)})} /></div>
                <div className="form-group"><label className="form-label">Discount (₹)</label><input className="form-input" type="number" min={0} value={form.discount} onChange={e => setForm({...form, discount: Number(e.target.value)})} /></div>
                <div className="form-group"><label className="form-label">Tax Rate (%)</label><input className="form-input" type="number" min={0} value={form.taxRate} onChange={e => setForm({...form, taxRate: Number(e.target.value)})} /></div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select className="form-input" value={form.paymentMethod} onChange={e => setForm({...form, paymentMethod: e.target.value})}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="online">Online</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
              <div style={{ padding: '0.75rem', background: 'rgba(245,158,11,0.1)', borderRadius: 8, fontSize: '0.85rem' }}>
                <b>Estimated Total:</b> ₹{Math.round((form.roomCharges - form.discount) * (1 + form.taxRate / 100))}
              </div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-hms btn-full">Create Bill</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
