const EmsParticipant = require('../models/EmsParticipant');
const EmsEvent = require('../models/EmsEvent');
const EmsTicket = require('../models/EmsTicket');

// GET /api/ems/participants?eventId=xxx
exports.getParticipants = async (req, res) => {
  try {
    const { eventId, search, checkInStatus, page = 1, limit = 20 } = req.query;
    const query = { ownerId: req.user.ownerId };
    if (eventId) query.eventId = eventId;
    if (checkInStatus !== undefined) query.checkInStatus = checkInStatus === 'true';
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { participantId: { $regex: search, $options: 'i' } },
    ];

    const total = await EmsParticipant.countDocuments(query);
    const participants = await EmsParticipant.find(query)
      .populate('eventId', 'title date')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, participants, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ems/participants
exports.addParticipant = async (req, res) => {
  try {
    const { eventId, name, email, phone, ticketType, ticketId } = req.body;

    // Check capacity
    const event = await EmsEvent.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (event.registeredCount >= event.capacity) {
      return res.status(400).json({ success: false, message: 'Event is at full capacity.' });
    }

    // Check for duplicate
    const existing = await EmsParticipant.findOne({ eventId, email });
    if (existing) return res.status(400).json({ success: false, message: 'Participant already registered for this event.' });

    // Generate Unique ID
    const participantId = `PRT-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    const participant = await EmsParticipant.create({ 
      eventId, 
      name, 
      email, 
      phone, 
      ticketType, 
      ticketId, 
      participantId,
      ownerId: req.user.ownerId // Add ownerId
    });

    // Increment counters
    await EmsEvent.findByIdAndUpdate(eventId, { $inc: { registeredCount: 1 } });
    if (ticketId) await EmsTicket.findByIdAndUpdate(ticketId, { $inc: { soldQty: 1 } });

    res.status(201).json({ success: true, participant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/ems/participants/:id
exports.removeParticipant = async (req, res) => {
  try {
    const participant = await EmsParticipant.findOneAndDelete({ _id: req.params.id, ownerId: req.user.ownerId });
    if (!participant) return res.status(404).json({ success: false, message: 'Participant not found.' });
    await EmsEvent.findByIdAndUpdate(participant.eventId, { $inc: { registeredCount: -1 } });
    res.json({ success: true, message: 'Participant removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/ems/participants/:id/checkin
exports.checkIn = async (req, res) => {
  try {
    const { status = true } = req.body;
    const participant = await EmsParticipant.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.ownerId },
      { 
        checkInStatus: status, 
        checkInTime: status ? new Date() : null 
      },
      { new: true }
    );
    if (!participant) return res.status(404).json({ success: false, message: 'Participant not found.' });
    res.json({ success: true, participant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
