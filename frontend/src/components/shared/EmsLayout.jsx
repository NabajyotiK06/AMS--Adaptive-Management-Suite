import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useEmsAuth } from '../../context/EmsAuthContext';
import { motion } from 'framer-motion';
import CustomCursor from './CustomCursor';
import Magnetic from './Magnetic';
import toast from 'react-hot-toast';
import { BASE_URL } from '../../api';
import { LayoutDashboard, Users, CalendarDays, UserCheck, Settings, Home, LogOut, Tent } from 'lucide-react';

const navItems = [
  { to: '/ems/dashboard', Icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/ems/team', Icon: Users, label: 'Team', ownerOnly: true },
  { to: '/ems/events', Icon: CalendarDays, label: 'Events' },
  { to: '/ems/participants', Icon: UserCheck, label: 'Participants' },
  { to: '/ems/settings', Icon: Settings, label: 'Settings' },
];

export default function EmsLayout() {
  const { user, logout } = useEmsAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out from EMS');
    navigate('/ems/login');
  };

  return (
    <div className="page-layout" style={{ cursor: 'none' }}>
      <CustomCursor />
      
      <aside className="sidebar floating-sidebar">
        <div className="sidebar-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {user?.logo ? (
              <img src={`${BASE_URL}${user.logo}`} alt="Logo" style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'contain' }} />
            ) : (
              <Tent size={32} color="var(--ems-primary)" />
            )}
            <div>
              <div className="brand-name" style={{ color: 'var(--text-primary)' }}>EMS</div>
              <div className="brand-sub">Event Management</div>
            </div>
          </div>
          {user && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem', fontWeight: 600 }}>{user.organizationName}</div>}
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">Navigation</div>
          {navItems.filter(item => !item.ownerOnly || user?.role === 'owner').map(({ to, Icon, label }) => (
            <Magnetic key={to} pull={0.05}>
              <NavLink to={to} className={({ isActive }) => `nav-link ems ${isActive ? 'active' : ''}`}>
                <span className="nav-icon"><Icon size={18} /></span>
                {label}
              </NavLink>
            </Magnetic>
          ))}
          <div style={{ margin: '1rem 0.5rem 0', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
            <Magnetic pull={0.1}>
              <NavLink to="/" className="nav-link" style={{ color: 'var(--text-muted)' }}>
                <span className="nav-icon"><Home size={18} /></span> Back to Hub
              </NavLink>
            </Magnetic>
          </div>
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="user-chip">
              <div className="user-avatar" style={{ background: 'var(--ems-primary)', color: 'white' }}>
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
              <Magnetic pull={0.4}>
                <button onClick={handleLogout} title="Logout" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'none', padding: '0.2rem', display: 'flex', alignItems: 'center' }}>
                  <LogOut size={18} />
                </button>
              </Magnetic>
            </div>
          )}
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
