import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useState, useEffect } from 'react';
import Magnetic from '../../components/shared/Magnetic';
import CustomCursor from '../../components/shared/CustomCursor';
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

// Interactive 3D Card Component
function SystemCard({ sys, index }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ['7.5deg', '-7.5deg']);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ['-7.5deg', '7.5deg']);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, delay: index * 0.2 }}
      style={{ perspective: 1000 }}
    >
      <motion.div
        className="system-card"
        style={{
          '--sys-color': sys.color,
          '--sys-glow': sys.glow,
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div style={{ transform: "translateZ(50px)" }}>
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
            <Magnetic pull={0.4}>
              <Link to={sys.registerPath} className="btn-system" style={{ background: sys.gradient, boxShadow: `0 4px 20px ${sys.glow}` }}>
                Get Started Free
              </Link>
            </Magnetic>
            <Magnetic pull={0.2}>
              <Link to={sys.loginPath} className="btn-system-outline" style={{ borderColor: sys.color, color: sys.color }}>
                Sign In
              </Link>
            </Magnetic>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Repulsive Particle Component
function InteractiveParticle({ id, mouseX, mouseY }) {
  const [position] = useState({
    x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1000),
    y: Math.random() * (typeof window !== 'undefined' ? window.innerHeight : 800),
  });

  const springConfig = { damping: 15, stiffness: 100, mass: 1 };
  const px = useSpring(position.x, springConfig);
  const py = useSpring(position.y, springConfig);

  useEffect(() => {
    // If mouse is within 150px, push particle away
    const unsubscribeX = mouseX.onChange((mx) => {
      const my = mouseY.get();
      const dx = px.get() - mx;
      const dy = py.get() - my;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 150 && distance > 0) {
        const force = (150 - distance) / 150;
        const pushX = (dx / distance) * force * 100;
        const pushY = (dy / distance) * force * 100;
        px.set(px.get() + pushX);
        py.set(py.get() + pushY);
      }
    });

    return () => unsubscribeX();
  }, [mouseX, mouseY, px, py]);

  return (
    <motion.div
      style={{
        position: 'absolute',
        width: 4,
        height: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: '50%',
        x: px,
        y: py,
      }}
    />
  );
}

export default function LandingPage() {
  const mouseX = useMotionValue(-1000);
  const mouseY = useMotionValue(-1000);

  const handleGlobalMouseMove = (e) => {
    mouseX.set(e.clientX);
    mouseY.set(e.clientY);
  };

  const spotlightSize = 600;

  return (
    <div className="landing" style={{ position: 'relative', overflow: 'hidden', cursor: 'none' }} onMouseMove={handleGlobalMouseMove}>
      <CustomCursor />
      
      {/* Interactive Mouse Spotlight & Particle Field */}
      <div className="landing-bg-elements" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        
        {/* Dynamic Spotlight */}
        <motion.div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: spotlightSize,
            height: spotlightSize,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(245, 158, 11, 0.05) 40%, transparent 70%)',
            x: useTransform(mouseX, x => x - spotlightSize / 2),
            y: useTransform(mouseY, y => y - spotlightSize / 2),
          }}
        />

        {/* Existing Floating Orbs */}
        <motion.div
          animate={{
            x: [0, 100, 0, -100, 0],
            y: [0, -50, 50, 100, 0],
            rotate: [0, 90, 180, 270, 360],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          style={{ position: 'absolute', top: '10%', left: '10%', width: '40vw', height: '40vw', background: 'var(--ems-glow)', filter: 'blur(100px)', borderRadius: '50%', opacity: 0.3 }}
        />
        
        {/* Render 30 interactive scattered particles */}
        {[...Array(30)].map((_, i) => (
          <InteractiveParticle key={i} id={i} mouseX={mouseX} mouseY={mouseY} />
        ))}
      </div>

      <div style={{ position: 'relative', zIndex: 1 }}>
      {/* Hero */}
      <header className="landing-header">
        <div className="header-brand">
          <span className="header-logo">⚡</span>
          <span className="header-name">AMS</span>
          <span className="header-sub">Adaptive Management Suite</span>
        </div>
      </header>

      <section className="hero">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="hero-badge"
        >
          🚀 Adaptive Management Suite
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, type: "spring" }}
          className="hero-title"
        >
          One Platform.<br />
          <span className="hero-accent">Infinite Systems.</span>
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="hero-desc"
        >
          AMS is a modular platform where each management system is completely independent.
          Pick the system you need, sign up, and start managing — with nothing shared between systems.
        </motion.p>
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.6 }}
          className="hero-arrow"
        >
          ↓ Choose your system
        </motion.div>
      </section>

      {/* System Cards */}
      <section className="systems-section">
        <div className="systems-grid">
          {systems.map((sys, index) => (
            <SystemCard key={sys.id} sys={sys} index={index} />
          ))}
        </div>
      </section>

      {/* Isolation callout */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="isolation-banner"
      >
        <div className="isolation-icon">🔒</div>
        <div>
          <h3>Completely Isolated Systems</h3>
          <p>Each system has its own users, data, and authentication. An account in EMS works only in EMS — never in HMS. Your data stays in its system, always.</p>
        </div>
      </motion.section>

      <footer className="landing-footer">
        <p>AMS – Adaptive Management Suite &copy; {new Date().getFullYear()}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>More systems coming soon</p>
      </footer>
      </div>
    </div>
  );
}
