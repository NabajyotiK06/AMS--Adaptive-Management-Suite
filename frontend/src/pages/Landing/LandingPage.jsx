import { Link } from 'react-router-dom';
import './Landing.css';

const systems = [
  {
    id: 'ems',
    icon: '🎪',
    name: 'Event Management',
    tagline: 'Plan. Sell. Execute.',
    description: 'Full-featured event management system for organizers. Create events, manage tickets, track participants, and run seamless check-ins.',
    color: 'var(--ems-primary)',
    gradient: 'var(--ems-gradient)',
    glow: 'var(--ems-glow)',
    features: ['Event Creation & Publishing', 'Ticket Types & Pricing', 'Participant Registration', 'Real-time Check-in', 'Dashboard Analytics', 'Category Management'],
    loginPath: '/ems/login',
    registerPath: '/ems/register',
  },
  {
    id: 'hms',
    icon: '🏨',
    name: 'Hotel Management',
    tagline: 'Check in. Check out. Thrive.',
    description: 'Comprehensive hotel management suite. Manage rooms, handle reservations, track guests, generate invoices, and coordinate housekeeping.',
    color: 'var(--hms-primary)',
    gradient: 'var(--hms-gradient)',
    glow: 'var(--hms-glow)',
    features: ['Room Management Grid', 'Guest Directory', 'Reservation System', 'Billing & Invoicing', 'Housekeeping Board', 'Revenue Analytics'],
    loginPath: '/hms/login',
    registerPath: '/hms/register',
  },
];

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Hero */}
      <header className="landing-header">
        <div className="header-brand">
          <span className="header-logo">⚡</span>
          <span className="header-name">AMS</span>
          <span className="header-sub">Adaptive Management Suite</span>
        </div>
      </header>

      <section className="hero">
        <div className="hero-badge">🚀 Adaptive Management Suite</div>
        <h1 className="hero-title">
          One Platform.<br />
          <span className="hero-accent">Infinite Systems.</span>
        </h1>
        <p className="hero-desc">
          AMS is a modular platform where each management system is completely independent.
          Pick the system you need, sign up, and start managing — with nothing shared between systems.
        </p>
        <div className="hero-arrow">↓ Choose your system</div>
      </section>

      {/* System Cards */}
      <section className="systems-section">
        <div className="systems-grid">
          {systems.map(sys => (
            <div key={sys.id} className="system-card" style={{ '--sys-color': sys.color, '--sys-glow': sys.glow }}>
              <div className="system-icon" style={{ background: sys.gradient }}>
                {sys.icon}
              </div>
              <div className="system-badge" style={{ color: sys.color, background: `${sys.glow}` }}>
                Independent System
              </div>
              <h2 className="system-name">{sys.name}</h2>
              <p className="system-tagline" style={{ color: sys.color }}>{sys.tagline}</p>
              <p className="system-desc">{sys.description}</p>

              <ul className="system-features">
                {sys.features.map(f => (
                  <li key={f}>
                    <span style={{ color: sys.color }}>✓</span> {f}
                  </li>
                ))}
              </ul>

              <div className="system-actions">
                <Link to={sys.registerPath} className="btn-system" style={{ background: sys.gradient, boxShadow: `0 4px 20px ${sys.glow}` }}>
                  Get Started Free
                </Link>
                <Link to={sys.loginPath} className="btn-system-outline" style={{ borderColor: sys.color, color: sys.color }}>
                  Sign In
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Isolation callout */}
      <section className="isolation-banner">
        <div className="isolation-icon">🔒</div>
        <div>
          <h3>Completely Isolated Systems</h3>
          <p>Each system has its own users, data, and authentication. An account in EMS works only in EMS — never in HMS. Your data stays in its system, always.</p>
        </div>
      </section>

      <footer className="landing-footer">
        <p>AMS – Adaptive Management Suite &copy; {new Date().getFullYear()}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>More systems coming soon</p>
      </footer>
    </div>
  );
}
