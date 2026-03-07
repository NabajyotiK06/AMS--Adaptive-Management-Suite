import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { emsApi } from '../../api';
import { useEmsAuth } from '../../context/EmsAuthContext';
import toast from 'react-hot-toast';

export default function EmsDashboard() {
  const { user } = useEmsAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    emsApi.get('/dashboard/stats')
      .then(r => setStats(r.data))
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;

  const statCards = stats ? [
    { icon: '🎪', label: 'Total Events', value: stats.stats.totalEvents, color: '#6366f1' },
    { icon: '✅', label: 'Published', value: stats.stats.publishedEvents, color: '#22c55e' },
    { icon: '📅', label: 'Upcoming', value: stats.stats.upcomingEvents, color: '#3b82f6' },
    { icon: '👥', label: 'Participants', value: stats.stats.totalParticipants, color: '#8b5cf6' },
    { icon: '🎫', label: 'Checked In', value: stats.stats.checkedIn, color: '#f59e0b' },
    { icon: '❌', label: 'Cancelled', value: stats.stats.cancelledEvents, color: '#ef4444' },
  ] : [];

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">👋 Welcome, {user?.name}</h1>
          <p className="page-subtitle">{user?.organizationName} · Event Management Dashboard</p>
        </div>
        <Link to="/ems/events" className="btn btn-primary-ems">+ Create Event</Link>
      </div>

      <div className="stats-grid mb-2">
        {statCards.map(({ icon, label, value, color }) => (
          <div key={label} className="stat-card glass-card">
            <div className="stat-icon" style={{ background: `${color}20` }}>{icon}</div>
            <div className="stat-value" style={{ color }}>{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem' }}>📅 Upcoming Events</h3>
          {stats?.upcoming?.length === 0 && (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-icon">🎪</div>
              <p>No upcoming events. <Link to="/ems/events" style={{ color: 'var(--ems-primary)' }}>Create one!</Link></p>
            </div>
          )}
          <div className="recent-list">
            {stats?.upcoming?.map(ev => (
              <Link key={ev._id} to={`/ems/events/${ev._id}`} className="recent-item" style={{ textDecoration: 'none' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{ev.title}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
                    📍 {ev.location} · {new Date(ev.date).toLocaleDateString()}
                  </div>
                </div>
                <span className="badge badge-success">Published</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem' }}>🕒 Recent Registrations</h3>
          {stats?.recentRegistrations?.length === 0 && (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No registrations yet.</div>
          )}
          <div className="recent-list">
            {stats?.recentRegistrations?.map(p => (
              <div key={p._id} className="recent-item">
                <div className="user-avatar" style={{ background: 'var(--ems-gradient)', width: 32, height: 32, fontSize: '0.75rem' }}>
                  {p.name?.charAt(0)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>{p.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{p.eventId?.title}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
