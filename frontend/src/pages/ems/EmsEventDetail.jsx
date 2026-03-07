import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import { emsApi } from '../../api';
import toast from 'react-hot-toast';

const STATUS_COLORS = { draft: 'gray', published: 'success', cancelled: 'danger', completed: 'info' };

export default function EmsEventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [addParticipantModal, setAddParticipantModal] = useState(false);
  const [addTicketModal, setAddTicketModal] = useState(false);
  const [editingTicket, setEditingTicket] = useState(null);
  const [pForm, setPForm] = useState({ name: '', email: '', phone: '', ticketType: 'General' });
  const [tForm, setTForm] = useState({ type: '', price: 0, totalQty: 50, description: '' });
  const [pSearch, setPSearch] = useState('');

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [evRes, partRes] = await Promise.all([
        emsApi.get(`/events/${id}`),
        emsApi.get('/participants', { params: { eventId: id } }),
      ]);
      setEvent(evRes.data.event);
      setTickets(evRes.data.tickets || []);
      setParticipants(partRes.data.participants);
    } catch { 
      if (!silent) toast.error('Failed to load event'); 
    } finally { 
      if (!silent) setLoading(false); 
    }
  };

  useEffect(() => { 
    load(); 
    const interval = setInterval(() => load(true), 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, [id]);

  const addParticipant = async (e) => {
    e.preventDefault();
    try {
      await emsApi.post('/participants', { ...pForm, eventId: id });
      toast.success('Participant added!');
      setAddParticipantModal(false);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const toggleCheckIn = async (pid, currentStatus) => {
    const newStatus = !currentStatus;
    try {
      await emsApi.patch(`/participants/${pid}/checkin`, { status: newStatus });
      toast.success(newStatus ? 'Checked in! ✅' : 'Check-in removed ↩️');
      load(true);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const removeParticipant = async (pid) => {
    if (!confirm('Remove participant?')) return;
    await emsApi.delete(`/participants/${pid}`);
    toast.success('Removed');
    load(true);
  };

  const addTicket = async (e) => {
    e.preventDefault();
    try {
      if (editingTicket) {
        await emsApi.put(`/events/${id}/tickets/${editingTicket._id}`, tForm);
        toast.success('Ticket updated! ✨');
      } else {
        await emsApi.post(`/events/${id}/tickets`, tForm);
        toast.success('Ticket type added! 🎫');
      }
      setAddTicketModal(false);
      setEditingTicket(null);
      setTForm({ type: '', price: 0, totalQty: 50, description: '' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const deleteTicket = async (ticketId) => {
    if (!confirm('Are you sure you want to delete this ticket type? This action cannot be undone.')) return;
    try {
      await emsApi.delete(`/events/${id}/tickets/${ticketId}`);
      toast.success('Ticket deleted');
      load();
    } catch (err) {
      toast.error('Failed to delete ticket');
    }
  };

  const openEditTicketModal = (ticket) => {
    setEditingTicket(ticket);
    setTForm({ 
      type: ticket.type, 
      price: ticket.price, 
      totalQty: ticket.totalQty, 
      description: ticket.description || '' 
    });
    setAddTicketModal(true);
  };

  const copyShareLink = (ticketId) => {
    const url = `${window.location.origin}/ems/public/tickets/${ticketId}`;
    navigator.clipboard.writeText(url);
    toast.success('Share link copied to clipboard! 🔗');
  };

  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;
  if (!event) return <div>Event not found.</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <Link to="/ems/events" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>← Events</Link>
          <h1 className="page-title" style={{ marginTop: '0.25rem' }}>{event.title}</h1>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
            <span className={`badge badge-${STATUS_COLORS[event.status]}`}>{event.status}</span>
            <span className="text-muted text-xs">📅 {new Date(event.date).toLocaleDateString()}</span>
            <span className="text-muted text-xs">📍 {event.location}</span>
            <span className="text-muted text-xs">👥 {event.registeredCount}/{event.capacity} registered</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-2">
        {['overview', 'participants', 'tickets'].map(t => (
          <button key={t} className={`btn ${tab === t ? 'btn-primary-ems' : 'btn-secondary'} btn-sm`} style={{ textTransform: 'capitalize' }} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid-2">
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Event Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              {event.description && <p>{event.description}</p>}
              {event.venue && <div>🏛️ <b>Venue:</b> {event.venue}</div>}
              {event.endDate && <div>🔚 <b>End Date:</b> {new Date(event.endDate).toLocaleDateString()}</div>}
              {event.tags?.length > 0 && <div>🏷️ {event.tags.map(t => <span key={t} className="badge badge-purple" style={{ marginRight: 4 }}>{t}</span>)}</div>}
            </div>
          </div>
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Capacity Stats</h3>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className="text-sm text-muted">Registered</span>
                <span className="font-bold">{event.registeredCount} / {event.capacity}</span>
              </div>
              <div style={{ background: 'var(--border)', borderRadius: 999, height: 8 }}>
                <div style={{ background: 'var(--ems-gradient)', borderRadius: 999, height: '100%', width: `${Math.min((event.registeredCount / event.capacity) * 100, 100)}%`, transition: 'width 0.5s ease' }} />
              </div>
            </div>
             <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{event.capacity - event.registeredCount} spots remaining</div>
           </div>
 
           <div className="glass-card" style={{ padding: '1.5rem' }}>
             <h3 style={{ marginBottom: '1rem' }}>Check-in Stats</h3>
             {(() => {
               const checkedInCount = participants.filter(p => p.checkInStatus).length;
               const percent = participants.length > 0 ? Math.round((checkedInCount / participants.length) * 100) : 0;
               return (
                 <>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                     <div style={{ 
                       position: 'relative', 
                       width: '80px', 
                       height: '80px', 
                       borderRadius: '50%', 
                       background: `conic-gradient(var(--ems-primary) ${percent}%, var(--border) 0)`,
                       display: 'flex',
                       alignItems: 'center',
                       justifyContent: 'center'
                     }}>
                       <div style={{ 
                         width: '64px', 
                         height: '64px', 
                         borderRadius: '50%', 
                         background: 'var(--bg-card)',
                         display: 'flex',
                         alignItems: 'center',
                         justifyContent: 'center',
                         fontSize: '0.9rem',
                         fontWeight: 700
                       }}>
                         {percent}%
                       </div>
                     </div>
                     <div>
                       <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ems-primary)' }}>{checkedInCount}</div>
                       <div className="text-muted text-sm">Attendess Checked In</div>
                       <div className="text-muted text-xs" style={{ marginTop: '0.25rem' }}>Out of {participants.length} registered</div>
                     </div>
                   </div>
                   <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem' }}>
                     <div style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', textAlign: 'center' }}>
                       <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{participants.length - checkedInCount}</div>
                       <div className="text-muted text-xs">Pending</div>
                     </div>
                     <div style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', textAlign: 'center' }}>
                       <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{checkedInCount}</div>
                       <div className="text-muted text-xs">Present</div>
                     </div>
                   </div>
                 </>
               );
             })()}
           </div>
         </div>
      )}

      {tab === 'participants' && (
        <div>
          <div className="flex justify-between mb-2" style={{ alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <span className="text-muted text-sm">{participants.length} participants</span>
              <div className="search-bar" style={{ maxWidth: 220, margin: 0, height: '32px' }}>
                <span className="search-icon" style={{ fontSize: '0.75rem' }}>🔍</span>
                <input 
                  className="form-input" 
                  placeholder="Filter by ID, Name..." 
                  value={pSearch} 
                  onChange={e => setPSearch(e.target.value)} 
                  style={{ paddingLeft: '2.1rem', fontSize: '0.8rem' }} 
                />
              </div>
            </div>
            <button className="btn btn-primary-ems btn-sm" onClick={() => setAddParticipantModal(true)}>+ Add</button>
          </div>
          {participants.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">👥</div><h3>No participants yet</h3></div>
          ) : (
            <div className="table-container">
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Ticket</th><th>Check-in</th><th>Actions</th></tr></thead>
                <tbody>
                  {participants.filter(p => 
                    p.name.toLowerCase().includes(pSearch.toLowerCase()) || 
                    p.email.toLowerCase().includes(pSearch.toLowerCase()) || 
                    (p.participantId && p.participantId.toLowerCase().includes(pSearch.toLowerCase()))
                  ).map(p => (
                    <tr key={p._id}>
                      <td className="text-muted text-xs" style={{ fontFamily: 'monospace' }}>{p.participantId || '—'}</td>
                      <td style={{ fontWeight: 500 }}>{p.name}</td>
                      <td className="text-muted">{p.email}</td>
                      <td className="text-muted">{p.phone || '—'}</td>
                      <td><span className="badge badge-purple">{p.ticketType}</span></td>
                      <td>
                        {p.checkInStatus ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span className="badge badge-success">✓ Checked in</span>
                              <button 
                                className="btn btn-secondary btn-sm" 
                                onClick={() => toggleCheckIn(p._id, true)}
                                style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                                title="Mark as not checked in"
                              >
                                ↩️
                              </button>
                            </div>
                            {p.checkInTime && (
                              <span className="text-muted text-xs" style={{ marginLeft: '0.2rem' }}>
                                🕒 {new Date(p.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                          </div>
                        ) : (
                          <button className="btn btn-secondary btn-sm" onClick={() => toggleCheckIn(p._id, false)}>Check In</button>
                        )}
                      </td>
                      <td><button className="btn btn-sm" onClick={() => removeParticipant(p._id)} style={{ color: 'var(--danger)', background: 'none', border: 'none' }}>🗑️</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'tickets' && (
        <div>
          <div className="flex justify-between mb-2">
            <span className="text-muted">{tickets.length} ticket type(s)</span>
            <button className="btn btn-primary-ems btn-sm" onClick={() => setAddTicketModal(true)}>+ Add Ticket Type</button>
          </div>
          {tickets.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">🎫</div><h3>No ticket types yet</h3></div>
          ) : (
            <div className="grid-3" style={{ marginTop: '0.5rem' }}>
              {tickets.map(t => (
                <div key={t._id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.25rem' }}>{t.type}</div>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button className="btn btn-sm btn-icon" onClick={() => openEditTicketModal(t)} style={{ background: 'none', border: 'none', fontSize: '0.9rem' }}>✏️</button>
                      <button className="btn btn-sm btn-icon" onClick={() => deleteTicket(t._id)} style={{ background: 'none', border: 'none', fontSize: '0.9rem', color: 'var(--danger)' }}>🗑️</button>
                    </div>
                  </div>
                  <div style={{ color: 'var(--ems-primary)', fontSize: '1.25rem', fontWeight: 800 }}>{t.price === 0 ? 'Free' : `₹${t.price}`}</div>
                  <div className="text-muted text-xs mt-1">{t.soldQty}/{t.totalQty} sold</div>
                  {t.description && <div className="text-muted text-xs mt-1">{t.description}</div>}
                  <div style={{ marginTop: 'auto' }}>
                    <button 
                      className="btn btn-secondary btn-sm btn-full" 
                      style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                      onClick={() => copyShareLink(t._id)}
                    >
                      🔗 Share Link
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Participant Modal */}
      {addParticipantModal && createPortal(
        <div className="modal-overlay" onClick={() => setAddParticipantModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Participant</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setAddParticipantModal(false)}>✕</button>
            </div>
            <form onSubmit={addParticipant} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" required value={pForm.name} onChange={e => setPForm({...pForm, name: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">Email *</label><input className="form-input" type="email" required value={pForm.email} onChange={e => setPForm({...pForm, email: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={pForm.phone} onChange={e => setPForm({...pForm, phone: e.target.value})} /></div>
              <div className="form-group">
                <label className="form-label">Ticket Type</label>
                <select className="form-input" value={pForm.ticketType} onChange={e => setPForm({...pForm, ticketType: e.target.value})}>
                  <option>General</option>
                  {tickets.map(t => <option key={t._id} value={t.type}>{t.type}</option>)}
                </select>
              </div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setAddParticipantModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-ems btn-full">Add Participant</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Add Ticket Modal */}
      {addTicketModal && createPortal(
        <div className="modal-overlay" onClick={() => { setAddTicketModal(false); setEditingTicket(null); setTForm({ type: '', price: 0, totalQty: 50, description: '' }); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTicket ? 'Edit Ticket Type' : 'Add Ticket Type'}</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => { setAddTicketModal(false); setEditingTicket(null); setTForm({ type: '', price: 0, totalQty: 50, description: '' }); }}>✕</button>
            </div>
            <form onSubmit={addTicket} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group"><label className="form-label">Type Name *</label><input className="form-input" required placeholder="VIP, General, Early Bird..." value={tForm.type} onChange={e => setTForm({...tForm, type: e.target.value})} /></div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Price (₹)</label><input className="form-input" type="number" min={0} value={tForm.price} onChange={e => setTForm({...tForm, price: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Total Qty</label><input className="form-input" type="number" min={1} value={tForm.totalQty} onChange={e => setTForm({...tForm, totalQty: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={tForm.description} onChange={e => setTForm({...tForm, description: e.target.value})} /></div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => { setAddTicketModal(false); setEditingTicket(null); setTForm({ type: '', price: 0, totalQty: 50, description: '' }); }}>Cancel</button>
                <button type="submit" className="btn btn-primary-ems btn-full">{editingTicket ? 'Update Ticket' : 'Add Ticket'}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
