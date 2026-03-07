const HmsGuest = require('../models/HmsGuest');
const HmsReservation = require('../models/HmsReservation');
const HmsOrder = require('../models/HmsOrder');
const HmsRoom = require('../models/HmsRoom');
const HmsBilling = require('../models/HmsBilling');

const getOwnerId = (user) => user.ownerId || user._id;

exports.getGuests = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const { search, page = 1, limit = 20 } = req.query;
    const query = { createdBy: ownerId };
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
    const total = await HmsGuest.countDocuments(query);
    const guests = await HmsGuest.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, guests, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getGuestDetails = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const guestId = req.params.id;
    const guest = await HmsGuest.findOne({ _id: guestId, createdBy: ownerId });
    if (!guest) return res.status(404).json({ success: false, message: 'Guest not found.' });

    // Get all reservations for this guest
    const reservations = await HmsReservation.find({ guestId, createdBy: ownerId })
      .populate('roomId', 'roomNumber type pricePerNight')
      .sort({ checkIn: -1 });

    // Get all orders for this guest
    const orders = await HmsOrder.find({ guestId, createdBy: ownerId })
      .sort({ createdAt: -1 });

    // Get all billings to extract extra charges
    const reservationIds = reservations.map(r => r._id);
    const billings = await HmsBilling.find({ reservationId: { $in: reservationIds }, createdBy: ownerId })
      .sort({ createdAt: -1 });

    res.json({ success: true, guest, reservations, orders, billings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getGuest = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const guest = await HmsGuest.findOne({ _id: req.params.id, createdBy: ownerId });
    if (!guest) return res.status(404).json({ success: false, message: 'Guest not found.' });
    res.json({ success: true, guest });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createGuest = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const guest = await HmsGuest.create({ ...req.body, createdBy: ownerId });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.status(201).json({ success: true, guest });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateGuest = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const guest = await HmsGuest.findOneAndUpdate({ _id: req.params.id, createdBy: ownerId }, req.body, { new: true });
    if (!guest) return res.status(404).json({ success: false, message: 'Guest not found.' });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, guest });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteGuest = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    await HmsGuest.findOneAndDelete({ _id: req.params.id, createdBy: ownerId });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, message: 'Guest deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
