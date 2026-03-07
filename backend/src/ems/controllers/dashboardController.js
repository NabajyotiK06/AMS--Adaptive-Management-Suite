const EmsEvent = require('../models/EmsEvent');
const EmsParticipant = require('../models/EmsParticipant');

// GET /api/ems/dashboard/stats
exports.getStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    const [totalEvents, publishedEvents, upcomingEvents, completedEvents, cancelledEvents] = await Promise.all([
      EmsEvent.countDocuments({ createdBy: userId }),
      EmsEvent.countDocuments({ createdBy: userId, status: 'published' }),
      EmsEvent.countDocuments({ createdBy: userId, date: { $gte: now }, status: { $in: ['published', 'draft'] } }),
      EmsEvent.countDocuments({ createdBy: userId, status: 'completed' }),
      EmsEvent.countDocuments({ createdBy: userId, status: 'cancelled' }),
    ]);

    // Total participants across all events
    const userEvents = await EmsEvent.find({ createdBy: userId }).select('_id');
    const eventIds = userEvents.map(e => e._id);
    const totalParticipants = await EmsParticipant.countDocuments({ eventId: { $in: eventIds } });
    const checkedIn = await EmsParticipant.countDocuments({ eventId: { $in: eventIds }, checkInStatus: true });

    // Upcoming events (next 5)
    const upcoming = await EmsEvent.find({ createdBy: userId, date: { $gte: now }, status: 'published' })
      .sort({ date: 1 })
      .limit(5);

    // Recent registrations (last 5)
    const recentRegistrations = await EmsParticipant.find({ eventId: { $in: eventIds } })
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
