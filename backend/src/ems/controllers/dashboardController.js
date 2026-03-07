const EmsEvent = require('../models/EmsEvent');
const EmsParticipant = require('../models/EmsParticipant');

// GET /api/ems/dashboard/stats
exports.getStats = async (req, res) => {
  try {
    const ownerId = req.user.ownerId;
    const now = new Date();

    const [totalEvents, publishedEvents, upcomingEvents, completedEvents, cancelledEvents] = await Promise.all([
      EmsEvent.countDocuments({ ownerId }),
      EmsEvent.countDocuments({ ownerId, status: 'published' }),
      EmsEvent.countDocuments({ ownerId, date: { $gte: now }, status: { $in: ['published', 'draft'] } }),
      EmsEvent.countDocuments({ ownerId, status: 'completed' }),
      EmsEvent.countDocuments({ ownerId, status: 'cancelled' }),
    ]);

    // Total participants across all events
    const totalParticipants = await EmsParticipant.countDocuments({ ownerId });
    const checkedIn = await EmsParticipant.countDocuments({ ownerId, checkInStatus: true });

    // Upcoming events (next 5)
    const upcoming = await EmsEvent.find({ ownerId, date: { $gte: now }, status: 'published' })
      .sort({ date: 1 })
      .limit(5);

    // Recent registrations (last 5)
    const recentRegistrations = await EmsParticipant.find({ ownerId })
      .populate('eventId', 'title')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: { totalEvents, publishedEvents, upcomingEvents, completedEvents, cancelledEvents, totalParticipants, checkedIn },
      upcoming,
      recentRegistrations,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
