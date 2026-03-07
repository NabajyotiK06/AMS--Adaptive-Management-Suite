import { useEffect, useState } from 'react';
import { hmsApi } from '../../api';
import { useHmsSocket } from '../../context/HmsSocketContext';
import { useHmsAuth } from '../../context/HmsAuthContext';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

export default function HmsDashboard() {
  const { user } = useHmsAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = () => {
    setLoading(true);
    hmsApi.get('/dashboard/stats')
      .then(r => setStats(r.data))
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  // Socket listener for real-time updates
  const socket = useHmsSocket();
  useEffect(() => {
    if (!socket) return;
    const handleSync = () => {
      console.log('🔄 Data mutated, refreshing dashboard...');
      fetchDashboard();
    };
    socket.on('hms_sync', handleSync);
    return () => socket.off('hms_sync', handleSync);
  }, [socket]);

  if (loading) return <div className="loading-center"><div className="spinner hms"></div></div>;

  const statCards = stats ? [
    { icon: '🛏️', label: 'Total Rooms', value: stats.stats.totalRooms, color: '#f59e0b' },
    { icon: '✅', label: 'Available', value: stats.stats.availableRooms, color: '#22c55e' },
    { icon: '🔴', label: 'Occupied', value: stats.stats.occupiedRooms, color: '#ef4444' },
    { icon: '🧹', label: 'Cleaning', value: stats.stats.cleaningRooms, color: '#3b82f6' },
    { icon: '👤', label: 'Total Guests', value: stats.stats.totalGuests, color: '#8b5cf6' },
    { icon: '📅', label: 'Pending Bookings', value: stats.stats.pendingReservations, color: '#f97316' },
    { icon: '📊', label: 'Occupancy', value: `${stats.stats.occupancyRate}%`, color: '#f59e0b' },
    { icon: '💰', label: 'Total Revenue', value: `₹${(stats.stats.totalRevenue || 0).toLocaleString()}`, color: '#22c55e' },
  ] : [];

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">👋 Welcome, {user?.name}</h1>
          <p className="page-subtitle">{user?.hotelName} · Hotel Management Dashboard</p>
        </div>
        <div className="flex gap-1">
          <Link to="/hms/rooms" className="btn btn-secondary">+ Add Room</Link>
          <Link to="/hms/reservations" className="btn btn-primary-hms">+ New Booking</Link>
        </div>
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
          <h3 style={{ marginBottom: '1.25rem' }}>📋 Recent Reservations</h3>
          {stats?.recentReservations?.length === 0 && (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-icon">📅</div>
              <p>No reservations yet. <Link to="/hms/reservations" style={{ color: 'var(--hms-primary)' }}>Create one!</Link></p>
            </div>
          )}
          <div className="recent-list">
            {stats?.recentReservations?.map(r => (
              <div key={r._id} className="recent-item">
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.guestId?.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    🛏️ Room {r.roomId?.roomNumber} · {new Date(r.checkIn).toLocaleDateString()} → {new Date(r.checkOut).toLocaleDateString()}
                  </div>
                </div>
                <span className={`badge badge-${r.status === 'confirmed' ? 'success' : r.status === 'checked-in' ? 'warning' : r.status === 'cancelled' ? 'danger' : 'info'}`}>{r.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem' }}>🏷️ Room Status Summary</h3>
          {[
            { s: 'Available', v: stats?.stats.availableRooms, color: '#22c55e' },
            { s: 'Occupied', v: stats?.stats.occupiedRooms, color: '#ef4444' },
            { s: 'Cleaning', v: stats?.stats.cleaningRooms, color: '#3b82f6' },
            { s: 'Maintenance', v: stats?.stats.maintenanceRooms, color: '#f59e0b' },
          ].map(({ s, v, color }) => (
            <div key={s} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                <span style={{ fontSize: '0.875rem' }}>{s}</span>
              </div>
              <span style={{ fontWeight: 700, color }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
