const EmsEvent = require('../models/EmsEvent');
const EmsParticipant = require('../models/EmsParticipant');
const EmsTicket = require('../models/EmsTicket');

// GET /api/ems/events
exports.getEvents = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 12 } = req.query;
    const query = { ownerId: req.user.ownerId };
    if (status) query.status = status;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { location: { $regex: search, $options: 'i' } },
    ];

    const total = await EmsEvent.countDocuments(query);
    const events = await EmsEvent.find(query)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, events, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/ems/events/:id
exports.getEvent = async (req, res) => {
  try {
    const event = await EmsEvent.findOne({ _id: req.params.id, ownerId: req.user.ownerId });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    const participants = await EmsParticipant.countDocuments({ eventId: event._id });
    const tickets = await EmsTicket.find({ eventId: event._id });
    res.json({ success: true, event, participantCount: participants, tickets });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/events
exports.createEvent = async (req, res) => {
  try {
    const event = await EmsEvent.create({ ...req.body, createdBy: req.user._id, ownerId: req.user.ownerId });
    res.status(201).json({ success: true, event });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/ems/events/:id
exports.updateEvent = async (req, res) => {
  try {
    const event = await EmsEvent.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.ownerId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    res.json({ success: true, event });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/ems/events/:id
exports.deleteEvent = async (req, res) => {
  try {
    const event = await EmsEvent.findOneAndDelete({ _id: req.params.id, ownerId: req.user.ownerId });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    // Cascade delete participants & tickets
    await EmsParticipant.deleteMany({ eventId: req.params.id });
    await EmsTicket.deleteMany({ eventId: req.params.id });
    res.json({ success: true, message: 'Event deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/ems/events/:id/tickets
exports.getTickets = async (req, res) => {
  try {
    const tickets = await EmsTicket.find({ eventId: req.params.id });
    res.json({ success: true, tickets });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/events/:id/tickets
exports.createTicket = async (req, res) => {
  try {
    const ticket = await EmsTicket.create({ ...req.body, eventId: req.params.id, ownerId: req.user.ownerId });
    res.status(201).json({ success: true, ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/ems/events/:eventId/tickets/:ticketId
exports.updateTicket = async (req, res) => {
  try {
    const ticket = await EmsTicket.findOneAndUpdate(
      { _id: req.params.ticketId, eventId: req.params.eventId, ownerId: req.user.ownerId }, 
      req.body, 
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found or unauthorized.' });
    res.json({ success: true, ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/ems/events/:eventId/tickets/:ticketId
exports.deleteTicket = async (req, res) => {
  try {
    const ticket = await EmsTicket.findOneAndDelete({ _id: req.params.ticketId, eventId: req.params.eventId, ownerId: req.user.ownerId });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found or unauthorized.' });
    res.json({ success: true, message: 'Ticket deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
