import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { hmsApi } from '../../api';
import toast from 'react-hot-toast';

export default function HmsGuests() {
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [details, setDetails] = useState({ reservations: [], orders: [] });
  const [detailsLoading, setDetailsLoading] = useState(false);
  const navigate = useNavigate();

  const fetch = async () => {
    try {
      const res = await hmsApi.get('/guests', { params: search ? { search } : {} });
      setGuests(res.data.guests);
    } catch { toast.error('Failed to load guests'); }
    finally { setLoading(false); }
  };

  const fetchDetails = async (guestId) => {
    setDetailsLoading(true);
    setSelectedGuest(guests.find(g => g._id === guestId));
    try {
      const res = await hmsApi.get(`/guests/${guestId}/details`);
      setDetails({ reservations: res.data.reservations, orders: res.data.orders });
    } catch { toast.error('Failed to load guest history'); }
    finally { setDetailsLoading(false); }
  };

  useEffect(() => { fetch(); }, [search]);

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">👤 Guests</h1><p className="page-subtitle">Directory of guests who have stayed with us</p></div>
      </div>

      <div className="search-bar mb-2" style={{ maxWidth: 400 }}>
        <span className="search-icon">🔍</span>
        <input className="form-input" placeholder="Search by name, email or phone..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.5rem' }} />
      </div>

      {loading ? <div className="loading-center"><div className="spinner hms"></div></div> :
        guests.length === 0 ? <div className="empty-state"><div className="empty-icon">👤</div><h3>No guests found</h3><p>Guests will appear here automatically when they book a room.</p></div> :
          <div className="table-container">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Nationality</th><th>ID Type</th><th>Stays</th><th style={{ textAlign: 'right' }}>View</th></tr></thead>
              <tbody>
                {guests.map(g => (
                  <tr key={g._id} onClick={() => fetchDetails(g._id)} style={{ cursor: 'pointer' }}>
                    <td><div style={{ fontWeight: 600 }}>{g.name}</div></td>
                    <td className="text-muted">{g.email}</td>
                    <td>{g.phone}</td>
                    <td className="text-muted">{g.nationality || '—'}</td>
                    <td><span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{g.idType?.replace('_', ' ')}</span></td>
                    <td style={{ color: 'var(--hms-primary)', fontWeight: 600 }}>{g.totalStays}</td>
                    <td style={{ textAlign: 'right' }}><button className="btn btn-secondary btn-sm">Details →</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }

      {selectedGuest && (
        <div className="modal-overlay" onClick={() => setSelectedGuest(null)}>
          <div className="modal" style={{ maxWidth: '800px', width: '90%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">👤 Guest Profile</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setSelectedGuest(null)}>✕</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: '75vh', overflowY: 'auto', paddingRight: '0.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <div><label className="text-muted text-xs uppercase" style={{ display: 'block', marginBottom: '4px' }}>Name</label><div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{selectedGuest.name}</div></div>
                <div><label className="text-muted text-xs uppercase" style={{ display: 'block', marginBottom: '4px' }}>Email</label><div>{selectedGuest.email}</div></div>
                <div><label className="text-muted text-xs uppercase" style={{ display: 'block', marginBottom: '4px' }}>Phone</label><div>{selectedGuest.phone}</div></div>
                <div><label className="text-muted text-xs uppercase" style={{ display: 'block', marginBottom: '4px' }}>Nationality</label><div>{selectedGuest.nationality || '—'}</div></div>
                <div><label className="text-muted text-xs uppercase" style={{ display: 'block', marginBottom: '4px' }}>ID Details</label><div className="text-sm">{selectedGuest.idType?.replace('_', ' ')}: {selectedGuest.idNumber || '—'}</div></div>
                <div><label className="text-muted text-xs uppercase" style={{ display: 'block', marginBottom: '4px' }}>Address</label><div className="text-sm">{selectedGuest.address || '—'}</div></div>
              </div>

              {detailsLoading ? <div className="loading-center" style={{ minHeight: '100px' }}><div className="spinner hms"></div></div> : (
                <>
                  <section>
                    <h3 style={{ fontSize: '0.9rem', color: 'var(--hms-primary)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>📅 Stay History</h3>
                    {details.reservations.length === 0 ? <p className="text-muted">No stays recorded.</p> : (
                      <div className="table-container" style={{ border: 'none', background: 'transparent' }}>
                        <table style={{ fontSize: '0.9rem' }}>
                          <thead><tr style={{ background: 'transparent' }}><th>Room</th><th>Stay Period</th><th>Status</th><th>Total Amount</th><th>Payment</th></tr></thead>
                          <tbody>
                            {details.reservations.map(r => (
                              <tr key={r._id} style={{ background: 'rgba(255,255,255,0.01)' }}>
                                <td><div style={{ fontWeight: 600 }}>#{r.roomId?.roomNumber}</div><div className="text-xs text-muted">{r.roomId?.type}</div></td>
                                <td><div className="text-sm">{new Date(r.checkIn).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })} — {new Date(r.checkOut).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}</div><div className="text-xs text-muted">{r.totalNights} nights</div></td>
                                <td><span className={`badge badge-sm badge-${r.status === 'confirmed' ? 'success' : r.status === 'checked-in' ? 'info' : 'gray'}`} style={{ textTransform: 'capitalize' }}>{r.status}</span></td>
                                <td style={{ fontWeight: 600 }}>₹{r.totalAmount?.toLocaleString()}</td>
                                <td>
                                    <div className="flex flex-col gap-0.25">
                                        <div className="text-xs uppercase" style={{ fontWeight: 700, color: r.paymentStatus === 'paid' ? 'var(--success)' : 'var(--warning)' }}>{r.paymentStatus}</div>
                                    </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <section>
                    <h3 style={{ fontSize: '0.9rem', color: 'var(--hms-primary)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>🛒 Service Orders</h3>
                    {details.orders.length === 0 ? <p className="text-muted">No orders found.</p> : (
                      <div className="grid-2" style={{ gap: '1rem' }}>
                        {details.orders.map(o => (
                          <div key={o._id} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '0.75rem' }}>
                            <div className="flex justify-between items-start mb-0.5">
                              <div className="text-xs text-muted">{new Date(o.createdAt).toLocaleString()}</div>
                              <span className={`badge badge-sm badge-${o.status === 'delivered' ? 'success' : 'warning'}`}>{o.status}</span>
                            </div>
                            <ul style={{ listStyle: 'none', padding: 0, margin: '0.5rem 0' }}>
                              {o.items.map((item, idx) => (
                                <li key={idx} className="flex justify-between text-sm">
                                  <span>{item.quantity}x {item.name}</span>
                                  <span>₹{item.price * item.quantity}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="flex justify-between pt-0.5 border-t border-dashed" style={{ fontWeight: 700 }}>
                              <span>Total</span>
                              <span style={{ color: 'var(--hms-primary)' }}>₹{o.totalAmount}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

