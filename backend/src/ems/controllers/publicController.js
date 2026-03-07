const EmsEvent = require('../models/EmsEvent');
const EmsTicket = require('../models/EmsTicket');
const EmsParticipant = require('../models/EmsParticipant');

// GET /api/ems/public/tickets/:id
exports.getPublicTicket = async (req, res) => {
  try {
    const ticket = await EmsTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });

    const event = await EmsEvent.findById(ticket.eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    res.json({ success: true, ticket, event });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/public/register
exports.publicRegister = async (req, res) => {
  try {
    const { ticketId, name, email, phone } = req.body;

    const ticket = await EmsTicket.findById(ticketId);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket type not found.' });

    const event = await EmsEvent.findById(ticket.eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    if (event.registeredCount >= event.capacity) {
      return res.status(400).json({ success: false, message: 'Event is at full capacity.' });
    }

    if (ticket.soldQty >= ticket.totalQty) {
      return res.status(400).json({ success: false, message: 'This ticket type is sold out.' });
    }

    // Check for duplicate
    const existing = await EmsParticipant.findOne({ eventId: event._id, email });
    if (existing) return res.status(400).json({ success: false, message: 'You are already registered for this event.' });

    // Generate Unique ID
    const participantId = `PRT-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    const participant = await EmsParticipant.create({
      eventId: event._id,
      name,
      email,
      phone,
      ticketType: ticket.type,
      ticketId: ticket._id,
      participantId,
      ownerId: event.ownerId // Inherit ownerId from event
    });

    // Increment counters
    await EmsEvent.findByIdAndUpdate(event._id, { $inc: { registeredCount: 1 } });
    await EmsTicket.findByIdAndUpdate(ticket._id, { $inc: { soldQty: 1 } });

    res.status(201).json({ success: true, message: 'Registration successful!', participant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
