const HmsRoom = require('../models/HmsRoom');
const HmsReservation = require('../models/HmsReservation');
const HmsGuest = require('../models/HmsGuest');
const HmsBilling = require('../models/HmsBilling');

const getOwnerId = (user) => user.ownerId || user._id;

exports.getStats = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const now = new Date();

    const [totalRooms, availableRooms, occupiedRooms, maintenanceRooms, cleaningRooms] = await Promise.all([
      HmsRoom.countDocuments({ createdBy: ownerId }),
      HmsRoom.countDocuments({ createdBy: ownerId, status: 'available' }),
      HmsRoom.countDocuments({ createdBy: ownerId, status: 'occupied' }),
      HmsRoom.countDocuments({ createdBy: ownerId, status: 'maintenance' }),
      HmsRoom.countDocuments({ createdBy: ownerId, status: 'cleaning' }),
    ]);

    const [totalGuests, pendingReservations, todayCheckIns, todayCheckOuts] = await Promise.all([
      HmsGuest.countDocuments({ createdBy: ownerId }),
      HmsReservation.countDocuments({ createdBy: ownerId, status: 'pending' }),
      HmsReservation.countDocuments({
        createdBy: ownerId,
        status: 'confirmed',
        checkIn: { $gte: new Date(now.setHours(0, 0, 0, 0)), $lte: new Date(now.setHours(23, 59, 59, 999)) },
      }),
      HmsReservation.countDocuments({
        createdBy: ownerId,
        status: 'checked-in',
        checkOut: { $gte: new Date(now.setHours(0, 0, 0, 0)), $lte: new Date(now.setHours(23, 59, 59, 999)) },
      }),
    ]);

    // Revenue (paid bills)
    const revenueData = await HmsBilling.aggregate([
      { $match: { createdBy: ownerId, paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);
    const totalRevenue = revenueData[0]?.total || 0;

    // Occupancy rate
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    // Recent reservations
    const recentReservations = await HmsReservation.find({ createdBy: ownerId })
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
