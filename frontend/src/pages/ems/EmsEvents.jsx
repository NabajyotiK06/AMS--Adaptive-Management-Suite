import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { emsApi } from '../../api';
import toast from 'react-hot-toast';

const STATUS_COLORS = { draft: 'gray', published: 'success', cancelled: 'danger', completed: 'info' };

export default function EmsEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', date: '', endDate: '', location: '', venue: '', capacity: 100, status: 'draft', category: 'General', tags: '' });
  
  const CATEGORIES = ['Technology', 'Conference', 'Workshop', 'Music', 'Sports', 'Food & Drink', 'Charity', 'Other'];

  const fetchEvents = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (status) params.status = status;
      const res = await emsApi.get('/events', { params });
      setEvents(res.data.events);
    } catch { toast.error('Failed to load events'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchEvents(); }, [search, status]);

  const openCreate = () => { setEditEvent(null); setForm({ title: '', description: '', date: '', endDate: '', location: '', venue: '', capacity: 100, status: 'draft', category: 'General', tags: '' }); setShowModal(true); };
  const openEdit = (ev) => { setEditEvent(ev); setForm({ ...ev, tags: ev.tags?.join(', ') || '', date: ev.date?.slice(0,10), endDate: ev.endDate?.slice(0,10) || '', category: ev.category || 'General' }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [] };
      if (editEvent) {
        await emsApi.put(`/events/${editEvent._id}`, payload);
        toast.success('Event updated!');
      } else {
        await emsApi.post('/events', payload);
        toast.success('Event created!');
      }
      setShowModal(false);
      fetchEvents();
    } catch (err) { toast.error(err.response?.data?.message || 'Error saving event'); }
  };

  const deleteEvent = async (id) => {
    if (!confirm('Delete this event and all its participants?')) return;
    await emsApi.delete(`/events/${id}`);
    toast.success('Event deleted');
    fetchEvents();
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🎪 Events</h1>
          <p className="page-subtitle">Manage all your events</p>
        </div>
        <button className="btn btn-primary-ems" onClick={openCreate}>+ Create Event</button>
      </div>

      {/* Filters */}
      <div className="flex gap-1 mb-2" style={{ flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
          <span className="search-icon">🔍</span>
          <input className="form-input" placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.5rem' }} />
        </div>
        <select className="form-input" style={{ width: 160 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner"></div></div>
      ) : events.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎪</div>
          <h3>No events yet</h3>
          <p>Create your first event to get started</p>
          <button className="btn btn-primary-ems mt-2" onClick={openCreate}>Create Event</button>
        </div>
      ) : (
        <div className="events-grid">
          {events.map(ev => (
            <div key={ev._id} className="event-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <span className={`badge badge-${STATUS_COLORS[ev.status]}`}>{ev.status}</span>
                <div className="flex gap-1">
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(ev)}>✏️</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => deleteEvent(ev._id)} style={{ color: 'var(--danger)' }}>🗑️</button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <div className="event-date-badge">📅 {new Date(ev.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                <div className="badge badge-purple">{ev.category || 'General'}</div>
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.4rem' }}>{ev.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.75rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{ev.description}</p>
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <span>📍 {ev.location}</span>
                <span>👥 {ev.registeredCount}/{ev.capacity}</span>
              </div>
              <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <Link to={`/ems/events/${ev._id}`} className="btn btn-secondary btn-sm btn-full">View Details →</Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editEvent ? 'Edit Event' : 'Create Event'}</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Event Title *</label>
                <input className="form-input" required value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Annual Tech Summit 2024" />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input className="form-input" type="date" required value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input className="form-input" type="date" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Location / City *</label>
                  <input className="form-input" required value={form.location} onChange={e => setForm({...form, location: e.target.value})} placeholder="New York" />
                </div>
                <div className="form-group">
                  <label className="form-label">Venue</label>
                  <input className="form-input" value={form.venue} onChange={e => setForm({...form, venue: e.target.value})} placeholder="Convention Center Hall A" />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input className="form-input" type="number" required min={1} value={form.capacity} onChange={e => setForm({...form, capacity: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-input" value={form.category} onChange={e => setForm({...form, category: e.target.value})} required>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tags (comma separated)</label>
                  <input className="form-input" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} placeholder="tech, conference, 2024" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Event description..." />
              </div>
              <div className="flex gap-1" style={{ marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-ems btn-full">{editEvent ? 'Update' : 'Create'} Event</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
