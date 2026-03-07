import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { hmsApi } from '../../api';
import { useHmsSocket } from '../../context/HmsSocketContext';
import toast from 'react-hot-toast';

const STATUS_COLOR = { pending: 'warning', partial: 'info', paid: 'success', refunded: 'gray' };

const calculateTotal = (roomCharges, extraCharges, discount, taxRate) => {
  const extrasTotal = extraCharges.reduce((sum, charge) => sum + (charge.amount || 0), 0);
  return Math.round(((Number(roomCharges) || 0) + extrasTotal - (Number(discount) || 0)) * (1 + (Number(taxRate) || 0) / 100));
};

export default function HmsBilling() {
  const [billings, setBillings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [form, setForm] = useState({ reservationId: '', roomCharges: 0, extraCharges: [], discount: 0, taxRate: 10, paymentMethod: 'cash', paymentStatus: 'pending', amountPaid: 0, notes: '' });
  const location = useLocation();
  const navigate = useNavigate();

  const fetch = async () => {
    try {
      const params = filter ? { paymentStatus: filter } : {};
      if (search) params.search = search;
      const [bRes, rRes] = await Promise.all([
        hmsApi.get('/billing', { params }),
        hmsApi.get('/reservations', { params: { status: ['checked-in', 'checked-out'] } })
      ]);
      setBillings(bRes.data.billings);
      setReservations(rRes.data.reservations);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [filter, search]);

  // Socket listener for real-time updates
  const socket = useHmsSocket();
  useEffect(() => {
    if (!socket) return;
    const handleSync = () => {
      console.log('🔄 Data mutated, refreshing billing...');
      fetch();
    };
    socket.on('hms_sync', handleSync);
    return () => socket.off('hms_sync', handleSync);
  }, [socket, filter, search]);

  useEffect(() => {
    if (form.reservationId && !editId) {
      const res = reservations.find(r => r._id === form.reservationId);
      if (res) setForm(prev => ({ ...prev, roomCharges: res.totalAmount || 0, taxRate: 10 }));
    }
  }, [form.reservationId, reservations]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const resId = params.get('resId');
    if (resId && reservations.length > 0) {
      setForm(prev => ({ ...prev, reservationId: resId }));
      setShowModal(true);
      // Clean up URL to avoid re-opening on refresh
      navigate(location.pathname, { replace: true });
    }
  }, [reservations, location.search, location.pathname, navigate]);

  const markPaid = async (id, totalAmount) => {
    await hmsApi.put(`/billing/${id}`, { paymentStatus: 'paid', amountPaid: totalAmount });
    toast.success('Marked as paid!');
    fetch();
  };

  const openEdit = (bill) => {
    setEditId(bill._id);
    setForm({
      reservationId: bill.reservationId?._id || '',
      roomCharges: bill.roomCharges || 0,
      extraCharges: bill.extraCharges || [],
      discount: bill.discount || 0,
      taxRate: bill.taxRate || 10,
      paymentMethod: bill.paymentMethod || 'cash',
      paymentStatus: bill.paymentStatus || 'pending',
      amountPaid: bill.amountPaid || 0,
      notes: bill.notes || ''
    });
    setShowModal(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await hmsApi.put(`/billing/${editId}`, form);
        toast.success('Bill updated!');
      } else {
        await hmsApi.post('/billing', form);
        toast.success('Bill created!');
      }
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">💰 Billing</h1><p className="page-subtitle">Manage invoices and payments</p></div>
        <button className="btn btn-primary-hms" onClick={() => { setEditId(null); setForm({ reservationId: '', roomCharges: 0, extraCharges: [], discount: 0, taxRate: 10, paymentMethod: 'cash', paymentStatus: 'pending', amountPaid: 0, notes: '' }); setShowModal(true); }}>+ Create Bill</button>
      </div>

      <div className="flex gap-2 mb-2 items-center flex-wrap">
        <div className="search-bar" style={{ flex: 1, minWidth: '250px' }}>
          <span className="search-icon">🔍</span>
          <input className="form-input" placeholder="Search by guest name, email, or phone..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.5rem' }} />
        </div>
        <div className="flex gap-1" style={{ overflowX: 'auto' }}>
          {['', 'pending', 'partial', 'paid', 'refunded'].map(s => (
            <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary-hms' : 'btn-secondary'}`} onClick={() => setFilter(s)} style={{ textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{s || 'All'}</button>
          ))}
        </div>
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
                    <td>
                        <div className="flex gap-1">
                            {b.paymentStatus !== 'paid' && <button className="btn btn-secondary btn-sm" onClick={() => markPaid(b._id, b.totalAmount)}>Mark Paid</button>}
                            <button className="btn btn-sm" style={{ border: '1px solid var(--hms-primary)', background: 'transparent', color: 'var(--hms-primary)', fontWeight: 600 }} onClick={() => openEdit(b)}>✎ Edit</button>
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
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editId ? 'Edit Bill' : 'Create Bill'}</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={submitForm} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '75vh', overflowY: 'auto', paddingRight: '0.5rem' }}>
              <div className="form-group">
                <label className="form-label">Reservation *</label>
                <select className="form-input" required value={form.reservationId} onChange={e => setForm({...form, reservationId: e.target.value})} disabled={!!editId}>
                  <option value="">Select reservation...</option>
                  {reservations.map(r => <option key={r._id} value={r._id}>{r.guestId?.name} - Room #{r.roomId?.roomNumber} (₹{r.totalAmount})</option>)}
                </select>
              </div>
              <div className="grid-3">
                <div className="form-group"><label className="form-label">Room Charges (₹)</label><input className="form-input" type="number" required min={0} value={form.roomCharges} onChange={e => setForm({...form, roomCharges: Number(e.target.value)})} /></div>
                <div className="form-group"><label className="form-label">Discount (₹)</label><input className="form-input" type="number" min={0} value={form.discount} onChange={e => setForm({...form, discount: Number(e.target.value)})} /></div>
                <div className="form-group"><label className="form-label">Tax Rate (%)</label><input className="form-input" type="number" min={0} value={form.taxRate} onChange={e => setForm({...form, taxRate: Number(e.target.value)})} /></div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <div className="flex justify-between items-center mb-1">
                  <h3 style={{ fontSize: '0.85rem', color: 'var(--hms-primary)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Extra Services / Items</h3>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({...form, extraCharges: [...form.extraCharges, { description: '', amount: 0 }]})}>+ Add Item</button>
                </div>
                {form.extraCharges.length === 0 ? <p className="text-muted text-sm m-0">No extra charges added manually.</p> : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {form.extraCharges.map((charge, idx) => (
                      <div key={idx} className="flex gap-1 items-start">
                        <div className="form-group" style={{ flex: 2, marginBottom: 0 }}>
                          <input className="form-input" placeholder="Description (e.g., Spa, Laundry)" value={charge.description} onKeyDown={e => e.key === 'Enter' && e.preventDefault()} onChange={e => {
                            const newCharges = [...form.extraCharges];
                            newCharges[idx].description = e.target.value;
                            setForm({...form, extraCharges: newCharges});
                          }} required />
                        </div>
                        <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                          <input className="form-input" type="number" min={0} placeholder="Amount (₹)" value={charge.amount || ''} onKeyDown={e => e.key === 'Enter' && e.preventDefault()} onChange={e => {
                            const newCharges = [...form.extraCharges];
                            newCharges[idx].amount = Number(e.target.value);
                            setForm({...form, extraCharges: newCharges});
                          }} required />
                        </div>
                        <button type="button" className="btn btn-sm" style={{ color: 'var(--danger)', background: 'none', border: '1px solid var(--border)', padding: '0.5rem 0.75rem' }} onClick={() => {
                          const newCharges = form.extraCharges.filter((_, i) => i !== idx);
                          let newAmount = form.amountPaid;
                          if (form.paymentStatus === 'paid') {
                            newAmount = calculateTotal(form.roomCharges, newCharges, form.discount, form.taxRate);
                          }
                          setForm({...form, extraCharges: newCharges, amountPaid: newAmount});
                        }}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select className="form-input" value={form.paymentMethod} onChange={e => setForm({...form, paymentMethod: e.target.value})}>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="online">Online</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Status</label>
                  <select className="form-input" value={form.paymentStatus} onChange={e => {
                      const newStatus = e.target.value;
                      let newAmount = form.amountPaid;
                      if (newStatus === 'paid') {
                          newAmount = calculateTotal(form.roomCharges, form.extraCharges, form.discount, form.taxRate);
                      }
                      setForm({...form, paymentStatus: newStatus, amountPaid: newAmount});
                  }}>
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Amount Paid (₹)</label>
                <input className="form-input" type="number" min={0} value={form.amountPaid} onChange={e => setForm({...form, amountPaid: Number(e.target.value)})} />
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
              <div style={{ padding: '0.75rem', background: 'rgba(245,158,11,0.1)', borderRadius: 8, fontSize: '0.85rem' }}>
                <b>Estimated Total:</b> ₹{calculateTotal(form.roomCharges, form.extraCharges, form.discount, form.taxRate).toLocaleString()}
              </div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-hms btn-full">{editId ? 'Save Changes' : 'Create Bill'}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
