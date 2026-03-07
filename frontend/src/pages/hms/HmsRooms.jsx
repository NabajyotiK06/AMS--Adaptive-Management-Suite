import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { hmsApi } from '../../api';
import { useHmsSocket } from '../../context/HmsSocketContext';
import toast from 'react-hot-toast';

const STATUS_DOT = { available: '🟢', occupied: '🔴', maintenance: '🟡', cleaning: '🔵' };
const ROOM_TYPES = ['single','double','twin','suite','deluxe','penthouse'];
const AMENITIES_LIST = ['WiFi','AC','TV','Mini Bar','Balcony','Jacuzzi','Sea View','Kitchen'];

export default function HmsRooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [editRoom, setEditRoom] = useState(null);
  const [form, setForm] = useState({ roomNumber: '', roomNumbers: '', type: 'single', floor: 1, pricePerNight: 0, capacity: 2, description: '', amenities: [] });
  const [viewMode, setViewMode] = useState('grid');
  
  // Date filter state
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');

  const fetch = async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (checkIn) params.checkIn = checkIn;
      if (checkOut) params.checkOut = checkOut;
      const res = await hmsApi.get('/rooms', { params });
      setRooms(res.data.rooms);
    } catch { toast.error('Failed to load rooms'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetch();
  }, [statusFilter, checkIn, checkOut]);

  // Socket listener for real-time updates
  const socket = useHmsSocket();
  useEffect(() => {
    if (!socket) return;
    const handleSync = () => {
      console.log('🔄 Data mutated, refreshing rooms...');
      fetch();
    };
    socket.on('hms_sync', handleSync);
    return () => socket.off('hms_sync', handleSync);
  }, [socket, statusFilter, checkIn, checkOut]);

  const openCreate = () => { setEditRoom(null); setBulkMode(false); setForm({ roomNumber: '', roomNumbers: '', type: 'single', floor: 1, pricePerNight: 0, capacity: 2, description: '', amenities: [] }); setShowModal(true); };
  const openEdit = (r) => { setEditRoom(r); setBulkMode(false); setForm({ ...r }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editRoom) { 
        await hmsApi.put(`/rooms/${editRoom._id}`, form); 
        toast.success('Room updated!'); 
      } else if (bulkMode) {
        const res = await hmsApi.post('/rooms/bulk', form);
        toast.success(res.data.message);
        if (res.data.skipped?.length > 0) {
          toast(`Skipped existing: ${res.data.skipped.join(', ')}`, { icon: 'ℹ️' });
        }
      } else { 
        await hmsApi.post('/rooms', form); 
        toast.success('Room added!'); 
      }
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const updateStatus = async (id, status) => { await hmsApi.patch(`/rooms/${id}/status`, { status }); toast.success(`Room marked as ${status}`); fetch(); };
  const deleteRoom = async (id) => { if (!confirm('Delete room?')) return; await hmsApi.delete(`/rooms/${id}`); toast.success('Deleted'); fetch(); };

  const toggleAmenity = (a) => setForm(f => ({ ...f, amenities: f.amenities.includes(a) ? f.amenities.filter(x => x !== a) : [...f.amenities, a] }));

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">🛏️ Rooms</h1><p className="page-subtitle">{rooms.length} rooms total</p></div>
        <div className="flex gap-1">
          <button className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary-hms' : 'btn-secondary'}`} onClick={() => setViewMode('grid')}>⊞ Grid</button>
          <button className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary-hms' : 'btn-secondary'}`} onClick={() => setViewMode('table')}>≡ Table</button>
          <button className="btn btn-primary-hms" onClick={openCreate}>+ Add Room</button>
        </div>
      </div>

      <div className="flex gap-2 mb-2 items-center flex-wrap">
        <div className="flex gap-1" style={{ flex: 1, minWidth: '300px' }}>
          {['', 'available', 'occupied', 'maintenance', 'cleaning'].map(s => (
            <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary-hms' : 'btn-secondary'}`} onClick={() => setStatusFilter(s)} style={{ textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{s || 'All Status'}</button>
          ))}
        </div>
        
        <div className="flex gap-1 items-center" style={{ background: 'rgba(255,255,255,0.02)', padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Check Availability:</span>
          <input 
            type="date" 
            className="form-input" 
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', width: 'auto' }} 
            value={checkIn}
            onChange={e => setCheckIn(e.target.value)}
            title="Check In Date"
          />
          <span style={{ color: 'var(--text-muted)' }}>→</span>
          <input 
            type="date" 
            className="form-input" 
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', width: 'auto' }} 
            value={checkOut}
            onChange={e => setCheckOut(e.target.value)}
            title="Check Out Date"
          />
          {(checkIn || checkOut) && (
            <button className="btn btn-sm btn-icon" style={{ background: 'none', border: 'none', color: 'var(--danger)' }} onClick={() => { setCheckIn(''); setCheckOut(''); }} title="Clear Dates">✕</button>
          )}
        </div>
      </div>

      {loading ? <div className="loading-center"><div className="spinner hms"></div></div> :
        rooms.length === 0 ? <div className="empty-state"><div className="empty-icon">🛏️</div><h3>No rooms found</h3><button className="btn btn-primary-hms mt-2" onClick={openCreate}>Add First Room</button></div> :
          viewMode === 'grid' ? (
            <div className="flex gap-2 items-start" style={{ overflowX: 'auto', paddingBottom: '1rem', minHeight: '60vh' }}>
              {Object.entries(rooms.reduce((acc, r) => {
                const f = r.floor || 1;
                if (!acc[f]) acc[f] = [];
                acc[f].push(r);
                return acc;
              }, {})).sort(([a], [b]) => a - b).map(([floor, floorRooms]) => (
                <div key={floor} className="floor-column" style={{ minWidth: '280px', flexShrink: 0, background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <div className="floor-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-1">
                      <span style={{ fontSize: '1.1rem' }}>🏢</span>
                      <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Floor {floor}</h2>
                    </div>
                    <span className="badge" style={{ fontSize: '0.65rem', opacity: 0.7 }}>{floorRooms.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {floorRooms.map(r => (
                      <div key={r._id} className="room-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                          <div className="room-number" style={{ fontSize: '1.2rem' }}>#{r.roomNumber}</div>
                          <div className={`room-status-dot ${r.status}`} title={r.status} />
                        </div>
                        <div className="room-type" style={{ fontSize: '0.7rem' }}>{r.type}</div>
                        <div className="room-price" style={{ color: 'var(--hms-primary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>₹{r.pricePerNight}</div>
                        <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.75rem' }}>
                          <select className="form-input" style={{ flex: 1, padding: '0.25rem', fontSize: '0.7rem' }} value={r.status} onChange={e => updateStatus(r._id, e.target.value)}>
                            <option value="available">Available</option>
                            <option value="occupied">Occupied</option>
                            <option value="cleaning">Cleaning</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                          <button className="btn btn-secondary btn-sm btn-icon" style={{ width: '28px', height: '28px' }} onClick={() => openEdit(r)}>✏️</button>
                          <button className="btn btn-sm btn-icon" style={{ width: '28px', height: '28px', color: 'var(--danger)', background: 'none', border: '1px solid var(--border)' }} onClick={() => deleteRoom(r._id)}>🗑️</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Type</th>
                    <th>Price/Night</th>
                    <th>Capacity</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                {Object.entries(rooms.reduce((acc, r) => {
                  const f = r.floor || 1;
                  if (!acc[f]) acc[f] = [];
                  acc[f].push(r);
                  return acc;
                }, {})).sort(([a], [b]) => a - b).map(([floor, floorRooms]) => (
                  <tbody key={floor}>
                    <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                      <td colSpan="6" style={{ padding: '0.5rem 1rem', fontWeight: 800, fontSize: '0.75rem', color: 'var(--hms-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        🏢 Floor {floor} <span style={{ opacity: 0.5, marginLeft: '0.5rem', fontWeight: 400 }}>({floorRooms.length} rooms)</span>
                      </td>
                    </tr>
                    {floorRooms.map(r => (
                      <tr key={r._id}>
                        <td style={{ fontWeight: 700 }}>#{r.roomNumber}</td>
                        <td style={{ textTransform: 'capitalize' }}>{r.type}</td>
                        <td style={{ color: 'var(--hms-primary)', fontWeight: 600 }}>₹{r.pricePerNight}</td>
                        <td>{r.capacity} pax</td>
                        <td>
                          <select 
                            className="form-input" 
                            style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem', width: 'auto', minWidth: '120px' }} 
                            value={r.status} 
                            onChange={e => updateStatus(r._id, e.target.value)}
                          >
                            <option value="available">🟢 Available</option>
                            <option value="occupied">🔴 Occupied</option>
                            <option value="cleaning">🔵 Cleaning</option>
                            <option value="maintenance">🟡 Maintenance</option>
                          </select>
                        </td>
                        <td className="flex gap-1" style={{ alignItems: 'center' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(r)}>Edit</button>
                          <button className="btn btn-sm" style={{ color: 'var(--danger)', background: 'none', border: '1px solid var(--border)', padding: '0.4rem' }} onClick={() => deleteRoom(r._id)}>🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          )
      }

      {showModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editRoom ? 'Edit Room' : bulkMode ? 'Bulk Add Rooms' : 'Add Room'}</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            {!editRoom && (
              <div className="flex gap-1 mb-2" style={{ background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '8px' }}>
                <button type="button" className={`btn btn-sm btn-full ${!bulkMode ? 'btn-primary-hms' : ''}`} onClick={() => setBulkMode(false)} style={{ border: 'none' }}>Single</button>
                <button type="button" className={`btn btn-sm btn-full ${bulkMode ? 'btn-primary-hms' : ''}`} onClick={() => setBulkMode(true)} style={{ border: 'none' }}>Bulk Add</button>
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="grid-2">
                {bulkMode && !editRoom ? (
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Room Numbers *</label>
                    <textarea 
                      className="form-input" 
                      required 
                      value={form.roomNumbers} 
                      onChange={e => setForm({...form, roomNumbers: e.target.value})} 
                      placeholder="e.g. 101-110, 201, 202, 205"
                      rows={2}
                    />
                    <p className="text-xs text-muted mt-1">Use comma for list or hyphen for range. (e.g. 101-110, 201)</p>
                  </div>
                ) : (
                  <div className="form-group"><label className="form-label">Room Number *</label><input className="form-input" required value={form.roomNumber} onChange={e => setForm({...form, roomNumber: e.target.value})} placeholder="101" /></div>
                )}
                <div className="form-group"><label className="form-label">Room Type *</label><select className="form-input" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>{ROOM_TYPES.map(t => <option key={t} value={t} style={{ textTransform: 'capitalize' }}>{t}</option>)}</select></div>
              </div>
              <div className="grid-3">
                <div className="form-group"><label className="form-label">Floor</label><input className="form-input" type="number" min={1} value={form.floor} onChange={e => setForm({...form, floor: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Price/Night (₹)</label><input className="form-input" type="number" min={0} required value={form.pricePerNight} onChange={e => setForm({...form, pricePerNight: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Capacity</label><input className="form-input" type="number" min={1} value={form.capacity} onChange={e => setForm({...form, capacity: e.target.value})} /></div>
              </div>
              <div className="form-group">
                <label className="form-label">Amenities</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {AMENITIES_LIST.map(a => <button type="button" key={a} className={`btn btn-sm ${form.amenities.includes(a) ? 'btn-primary-hms' : 'btn-secondary'}`} onClick={() => toggleAmenity(a)}>{a}</button>)}
                </div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-hms btn-full">{editRoom ? 'Update' : bulkMode ? `Add Rooms` : 'Add Room'}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
