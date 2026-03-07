const HmsRoom = require('../models/HmsRoom');
const HmsReservation = require('../models/HmsReservation');
const HmsGuest = require('../models/HmsGuest');
const HmsBilling = require('../models/HmsBilling');

exports.getStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    const [totalRooms, availableRooms, occupiedRooms, maintenanceRooms, cleaningRooms] = await Promise.all([
      HmsRoom.countDocuments({ createdBy: userId }),
      HmsRoom.countDocuments({ createdBy: userId, status: 'available' }),
      HmsRoom.countDocuments({ createdBy: userId, status: 'occupied' }),
      HmsRoom.countDocuments({ createdBy: userId, status: 'maintenance' }),
      HmsRoom.countDocuments({ createdBy: userId, status: 'cleaning' }),
    ]);

    const [totalGuests, pendingReservations, todayCheckIns, todayCheckOuts] = await Promise.all([
      HmsGuest.countDocuments({ createdBy: userId }),
      HmsReservation.countDocuments({ createdBy: userId, status: 'pending' }),
      HmsReservation.countDocuments({
        createdBy: userId,
        status: 'confirmed',
        checkIn: { $gte: new Date(now.setHours(0, 0, 0, 0)), $lte: new Date(now.setHours(23, 59, 59, 999)) },
      }),
      HmsReservation.countDocuments({
        createdBy: userId,
        status: 'checked-in',
        checkOut: { $gte: new Date(now.setHours(0, 0, 0, 0)), $lte: new Date(now.setHours(23, 59, 59, 999)) },
      }),
    ]);

    // Revenue (paid bills)
    const revenueData = await HmsBilling.aggregate([
      { $match: { createdBy: userId, paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);
    const totalRevenue = revenueData[0]?.total || 0;

    // Occupancy rate
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    // Recent reservations
    const recentReservations = await HmsReservation.find({ createdBy: userId })
      .populate('guestId', 'name email')
      .populate('roomId', 'roomNumber type')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        totalRooms, availableRooms, occupiedRooms, maintenanceRooms, cleaningRooms,
        totalGuests, pendingReservations, todayCheckIns, todayCheckOuts,
        totalRevenue, occupancyRate,
      },
      recentReservations,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
