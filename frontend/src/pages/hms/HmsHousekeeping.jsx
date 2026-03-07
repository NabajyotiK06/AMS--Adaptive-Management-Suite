import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { hmsApi } from '../../api';
import { useHmsSocket } from '../../context/HmsSocketContext';
import toast from 'react-hot-toast';

export default function HmsHousekeeping() {
  const [tasks, setTasks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ roomId: '', assignedTo: '', priority: 'normal', notes: '', scheduledDate: new Date().toISOString().slice(0, 10) });

  const fetch = async () => {
    try {
      const [tRes, rRes] = await Promise.all([hmsApi.get('/housekeeping'), hmsApi.get('/rooms')]);
      setTasks(tRes.data.tasks);
      setRooms(rRes.data.rooms);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  // Socket listener for real-time updates
  const socket = useHmsSocket();
  useEffect(() => {
    if (!socket) return;
    const handleSync = () => {
      console.log('🔄 Data mutated, refreshing housekeeping...');
      fetch();
    };
    socket.on('hms_sync', handleSync);
    return () => socket.off('hms_sync', handleSync);
  }, [socket]);

  const updateStatus = async (id, status) => { await hmsApi.put(`/housekeeping/${id}`, { status }); toast.success('Updated!'); fetch(); };

  const createTask = async (e) => {
    e.preventDefault();
    try {
      await hmsApi.post('/housekeeping', form);
      toast.success('Task created!');
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const del = async (id) => { await hmsApi.delete(`/housekeeping/${id}`); toast.success('Deleted'); fetch(); };

  const columns = [
    { key: 'pending', label: '⏳ Pending', color: 'var(--warning)' },
    { key: 'in-progress', label: '🔄 In Progress', color: 'var(--info)' },
    { key: 'done', label: '✅ Done', color: 'var(--success)' },
  ];

  if (loading) return <div className="loading-center"><div className="spinner hms"></div></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">🧹 Housekeeping</h1><p className="page-subtitle">Manage room cleaning tasks</p></div>
        <button className="btn btn-primary-hms" onClick={() => { setForm({ roomId: '', assignedTo: '', priority: 'normal', notes: '', scheduledDate: new Date().toISOString().slice(0, 10) }); setShowModal(true); }}>+ Assign Task</button>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">🧹</div><h3>No housekeeping tasks</h3><button className="btn btn-primary-hms mt-2" onClick={() => setShowModal(true)}>Create Task</button></div>
      ) : (
        <div className="hk-board">
          {columns.map(col => (
            <div key={col.key} className="hk-column">
              <div className="hk-column-header" style={{ color: col.color }}>{col.label} ({tasks.filter(t => t.status === col.key).length})</div>
              {tasks.filter(t => t.status === col.key).map(task => (
                <div key={task._id} className="hk-task">
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Room #{task.roomId?.roomNumber}</div>
                  <div className="text-muted text-xs">{task.roomId?.type} · Floor {task.roomId?.floor}</div>
                  {task.assignedTo && <div className="text-xs mt-1">👤 {task.assignedTo}</div>}
                  <span className={`badge badge-${task.priority === 'urgent' ? 'danger' : task.priority === 'normal' ? 'info' : 'gray'} mt-1`}>{task.priority}</span>
                  {task.notes && <div className="text-muted text-xs mt-1">{task.notes}</div>}
                  <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                    {col.key !== 'in-progress' && col.key !== 'done' && <button className="btn btn-secondary btn-sm" style={{ flex: 1, fontSize: '0.7rem' }} onClick={() => updateStatus(task._id, 'in-progress')}>Start</button>}
                    {col.key === 'in-progress' && <button className="btn btn-secondary btn-sm" style={{ flex: 1, fontSize: '0.7rem' }} onClick={() => updateStatus(task._id, 'done')}>Done</button>}
                    <button className="btn btn-sm btn-icon" onClick={() => del(task._id)} style={{ color: 'var(--danger)', background: 'none', border: '1px solid var(--border)' }}>🗑️</button>
                  </div>
                </div>
              ))}
              {tasks.filter(t => t.status === col.key).length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '2rem 0' }}>No tasks</div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Housekeeping Task</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={createTask} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Room *</label>
                <select className="form-input" required value={form.roomId} onChange={e => setForm({...form, roomId: e.target.value})}>
                  <option value="">Select room...</option>
                  {rooms.map(r => <option key={r._id} value={r._id}>#{r.roomNumber} - {r.type} (Floor {r.floor})</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" placeholder="Staff name" value={form.assignedTo} onChange={e => setForm({...form, assignedTo: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Priority</label>
                  <select className="form-input" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="form-group"><label className="form-label">Scheduled Date</label><input className="form-input" type="date" value={form.scheduledDate} onChange={e => setForm({...form, scheduledDate: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-secondary btn-full" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary-hms btn-full">Create Task</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
