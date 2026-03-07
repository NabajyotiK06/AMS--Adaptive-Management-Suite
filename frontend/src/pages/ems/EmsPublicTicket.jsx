import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

export default function EmsPublicTicket() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API_URL}/ems/public/tickets/${id}`);
        setData(res.data);
      } catch (err) {
        toast.error('Ticket not found or event deactivated.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id, API_URL]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/ems/public/register`, { ...form, ticketId: id });
      toast.success('Registration successful!');
      setRegistered(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;
  if (!data) return <div className="loading-center"><h3>Ticket not found</h3></div>;

  const { event, ticket } = data;

  if (registered) {
    return (
      <div className="landing-container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
        <div className="glass-card" style={{ maxWidth: 500, width: '100%', padding: '3rem', textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
          <h1 style={{ marginBottom: '1rem' }}>You're Registered!</h1>
          <p className="text-muted" style={{ marginBottom: '2rem' }}>We've sent a confirmation to <b>{form.email}</b>. We can't wait to see you at <b>{event.title}</b>!</p>
          <button className="btn btn-primary-ems btn-full" onClick={() => window.location.reload()}>Register Another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="landing-container" style={{ minHeight: '100vh', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: '2rem' }}>
        
        {/* Event Details */}
        <div className="glass-card fade-in" style={{ padding: '2rem' }}>
          <div className="badge badge-purple" style={{ marginBottom: '1rem' }}>{event.category || 'Event'}</div>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '1.5rem', lineHeight: 1.2 }}>{event.title}</h1>
          
          <div style={{ display: 'grid', gap: '1.5rem', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '1.5rem' }}>📅</span>
              <div>
                <div style={{ fontWeight: 700 }}>Date & Time</div>
                <div className="text-muted">{new Date(event.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '1.5rem' }}>📍</span>
              <div>
                <div style={{ fontWeight: 700 }}>Location</div>
                <div className="text-muted">{event.location}</div>
                {event.venue && <div className="text-muted" style={{ fontSize: '0.9rem' }}>{event.venue}</div>}
              </div>
            </div>
            {event.description && (
              <div style={{ marginTop: '1rem' }}>
                <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>About this event</div>
                <p className="text-muted" style={{ lineHeight: 1.6 }}>{event.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Registration Form */}
        <div className="glass-card fade-in" style={{ padding: '2rem', height: 'fit-content', position: 'sticky', top: '2rem' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '0.5rem' }}>Get Your Ticket</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '12px' }}>
              <span style={{ fontWeight: 600 }}>{ticket.type}</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ems-primary)' }}>{ticket.price === 0 ? 'FREE' : `₹${ticket.price}`}</span>
            </div>
            {ticket.description && <p className="text-muted text-xs" style={{ marginTop: '0.5rem', paddingLeft: '0.5rem' }}>{ticket.description}</p>}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input 
                className="form-input" 
                required 
                placeholder="John Doe"
                value={form.name}
                onChange={e => setForm({...form, name: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input 
                className="form-input" 
                type="email" 
                required 
                placeholder="john@example.com"
                value={form.email}
                onChange={e => setForm({...form, email: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input 
                className="form-input" 
                placeholder="+91 XXXXX XXXXX"
                value={form.phone}
                onChange={e => setForm({...form, phone: e.target.value})}
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary-ems btn-full" 
              style={{ marginTop: '1rem', height: '3.5rem', fontSize: '1.1rem' }}
              disabled={submitting || ticket.soldQty >= ticket.totalQty}
            >
              {submitting ? 'Processing...' : ticket.soldQty >= ticket.totalQty ? 'Sold Out' : 'Register Now'}
            </button>
            <p className="text-muted text-center text-xs">By registering, you agree to the event terms and conditions.</p>
          </form>
        </div>

      </div>
    </div>
  );
}
