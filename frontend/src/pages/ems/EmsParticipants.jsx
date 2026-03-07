import { useEffect, useState } from 'react';
import { emsApi } from '../../api';
import toast from 'react-hot-toast';

export default function EmsParticipants() {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetch = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await emsApi.get('/participants', { params: search ? { search } : {} });
      setParticipants(res.data.participants);
    } catch { 
      if (!silent) toast.error('Failed to load'); 
    } finally { 
      if (!silent) setLoading(false); 
    }
  };

  useEffect(() => { 
    fetch(); 
    const interval = setInterval(() => fetch(true), 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, [search]);

  const toggleCheckIn = async (pid, currentStatus) => {
    const newStatus = !currentStatus;
    try {
      await emsApi.patch(`/participants/${pid}/checkin`, { status: newStatus });
      toast.success(newStatus ? 'Checked in!' : 'Check-in removed');
      fetch(true);
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">👥 All Participants</h1><p className="page-subtitle">View and manage participants across all events</p></div>
      </div>
      <div className="search-bar mb-2" style={{ maxWidth: 400 }}>
        <span className="search-icon">🔍</span>
        <input className="form-input" placeholder="Search participants..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.5rem' }} />
      </div>
      {loading ? <div className="loading-center"><div className="spinner"></div></div> :
        participants.length === 0 ? <div className="empty-state"><div className="empty-icon">👥</div><h3>No participants found</h3></div> :
          <div className="table-container">
            <table>
              <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Event</th><th>Ticket Type</th><th>Check-in</th><th>Registered</th></tr></thead>
              <tbody>
                {participants.map(p => (
                   <tr key={p._id}>
                     <td className="text-muted text-xs" style={{ fontFamily: 'monospace' }}>{p.participantId || '—'}</td>
                     <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td className="text-muted">{p.email}</td>
                    <td className="text-muted">{p.eventId?.title || '—'}</td>
                    <td><span className="badge badge-purple">{p.ticketType}</span></td>
                    <td>
                      {p.checkInStatus ? (
                        <span className="badge badge-success">✓ Checked In</span>
                      ) : (
                        <button className="btn btn-secondary btn-sm" onClick={() => toggleCheckIn(p._id, false)}>Check In</button>
                      )}
                    </td>
                    <td className="text-muted text-xs">{new Date(p.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }
    </div>
  );
}
