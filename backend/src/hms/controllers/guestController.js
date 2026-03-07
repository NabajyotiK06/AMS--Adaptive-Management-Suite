const HmsGuest = require('../models/HmsGuest');
const HmsReservation = require('../models/HmsReservation');
const HmsOrder = require('../models/HmsOrder');
const HmsRoom = require('../models/HmsRoom');

exports.getGuests = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = { createdBy: req.user._id };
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
    const guestId = req.params.id;
    const guest = await HmsGuest.findOne({ _id: guestId, createdBy: req.user._id });
    if (!guest) return res.status(404).json({ success: false, message: 'Guest not found.' });

    // Get all reservations for this guest
    const reservations = await HmsReservation.find({ guestId, createdBy: req.user._id })
      .populate('roomId', 'roomNumber type pricePerNight')
      .sort({ checkIn: -1 });

    // Get all orders for this guest
    const orders = await HmsOrder.find({ guestId, createdBy: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ success: true, guest, reservations, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getGuest = async (req, res) => {
  try {
    const guest = await HmsGuest.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!guest) return res.status(404).json({ success: false, message: 'Guest not found.' });
    res.json({ success: true, guest });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createGuest = async (req, res) => {
  try {
    const guest = await HmsGuest.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, guest });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateGuest = async (req, res) => {
  try {
    const guest = await HmsGuest.findOneAndUpdate({ _id: req.params.id, createdBy: req.user._id }, req.body, { new: true });
    if (!guest) return res.status(404).json({ success: false, message: 'Guest not found.' });
    res.json({ success: true, guest });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteGuest = async (req, res) => {
  try {
    await HmsGuest.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    res.json({ success: true, message: 'Guest deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
