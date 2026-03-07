import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useHmsAuth } from '../../context/HmsAuthContext';
import toast from 'react-hot-toast';
import { BASE_URL } from '../../api';

const navItems = [
  { to: '/hms/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/hms/team', icon: '👔', label: 'Staff', ownerOnly: true },
  { to: '/hms/rooms', icon: '🛏️', label: 'Rooms' },
  { to: '/hms/guests', icon: '👤', label: 'Guests' },
  { to: '/hms/reservations', icon: '📅', label: 'Reservations' },
  { to: '/hms/billing', icon: '💰', label: 'Billing' },
  { to: '/hms/housekeeping', icon: '🧹', label: 'Housekeeping' },
  { to: '/hms/settings', icon: '⚙️', label: 'Settings' },
];

export default function HmsLayout() {
  const { user, logout } = useHmsAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out from HMS');
    navigate('/hms/login');
  };

  return (
    <div className="page-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {user?.logo ? (
              <img src={`${BASE_URL}${user.logo}`} alt="Logo" style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'contain', background: 'var(--bg-card)' }} />
            ) : (
              <span style={{ fontSize: '1.5rem' }}>🏨</span>
            )}
            <div>
              <div className="brand-name" style={{ background: 'var(--hms-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>HMS</div>
              <div className="brand-sub">Hotel Management</div>
            </div>
          </div>
          {user && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem', fontWeight: 600 }}>{user.hotelName}</div>}
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">Navigation</div>
          {navItems.filter(item => !item.ownerOnly || user?.role === 'owner').map(({ to, icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link hms ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">{icon}</span>
              {label}
            </NavLink>
          ))}
          <div style={{ margin: '1rem 0.5rem 0', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
            <NavLink to="/" className="nav-link" style={{ color: 'var(--text-muted)' }}>
              <span className="nav-icon">🏠</span> Back to Hub
            </NavLink>
          </div>
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="user-chip">
              <div className="user-avatar" style={{ background: 'var(--hms-gradient)' }}>
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
              <button onClick={handleLogout} title="Logout" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1rem', cursor: 'pointer' }}>↩️</button>
            </div>
          )}
        </div>
      </aside>

      <main className="main-content fade-in">
        <Outlet />
      </main>
    </div>
  );
}
