const HmsReservation = require('../models/HmsReservation');
const HmsRoom = require('../models/HmsRoom');
const HmsGuest = require('../models/HmsGuest');

exports.getReservations = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = { createdBy: req.user._id };
    if (status) query.status = status;

    const total = await HmsReservation.countDocuments(query);
    const reservations = await HmsReservation.find(query)
      .populate('guestId', 'name email phone')
      .populate('roomId', 'roomNumber type pricePerNight')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, reservations, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getReservation = async (req, res) => {
  try {
    const reservation = await HmsReservation.findOne({ _id: req.params.id, createdBy: req.user._id })
      .populate('guestId')
      .populate('roomId');
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found.' });
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createReservation = async (req, res) => {
  try {
    const { 
      roomId, checkIn, checkOut, 
      guestName, guestEmail, guestPhone, 
      guestNationality, guestIdType, guestIdNumber, guestAddress 
    } = req.body;

    // 1. Find or create guest
    let guest = await HmsGuest.findOne({ email: guestEmail.toLowerCase(), createdBy: req.user._id });
    if (guest) {
      // Update existing guest details if provided
      guest.name = guestName;
      guest.phone = guestPhone;
      if (guestNationality) guest.nationality = guestNationality;
      if (guestIdType) guest.idType = guestIdType;
      if (guestIdNumber) guest.idNumber = guestIdNumber;
      if (guestAddress) guest.address = guestAddress;
      await guest.save();
    } else {
      guest = await HmsGuest.create({
        name: guestName,
        email: guestEmail,
        phone: guestPhone,
        nationality: guestNationality,
        idType: guestIdType,
        idNumber: guestIdNumber,
        address: guestAddress,
        createdBy: req.user._id
      });
    }

    // 2. Check room availability
    const conflicts = await HmsReservation.findOne({
      roomId,
      status: { $in: ['confirmed', 'checked-in'] },
      $or: [
        { checkIn: { $lt: new Date(checkOut) }, checkOut: { $gt: new Date(checkIn) } },
      ],
    });
    if (conflicts) return res.status(400).json({ success: false, message: 'Room is not available for selected dates.' });

    // 3. Calculate total amount
    const room = await HmsRoom.findById(roomId);
    const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
    const totalAmount = room ? room.pricePerNight * nights : 0;

    const reservation = await HmsReservation.create({ 
      ...req.body, 
      guestId: guest._id,
      totalAmount, 
      createdBy: req.user._id 
    });
    res.status(201).json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateReservation = async (req, res) => {
  try {
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      req.body, { new: true }
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found.' });
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.checkIn = async (req, res) => {
  try {
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id, status: 'confirmed' },
      { status: 'checked-in' }, { new: true }
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found or not confirmed.' });
    await HmsRoom.findByIdAndUpdate(reservation.roomId, { status: 'occupied' });
    // Increment guest stays
    await HmsGuest.findByIdAndUpdate(reservation.guestId, { $inc: { totalStays: 1 } });
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.checkOut = async (req, res) => {
  try {
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id, status: 'checked-in' },
      { status: 'checked-out' }, { new: true }
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found or not checked-in.' });
    await HmsRoom.findByIdAndUpdate(reservation.roomId, { status: 'cleaning' });
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateReservationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      { status }, { new: true }
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found.' });
    
    // Sync room status if needed
    if (status === 'checked-in') {
      await HmsRoom.findByIdAndUpdate(reservation.roomId, { status: 'occupied' });
      await HmsGuest.findByIdAndUpdate(reservation.guestId, { $inc: { totalStays: 1 } });
    } else if (status === 'checked-out') {
      await HmsRoom.findByIdAndUpdate(reservation.roomId, { status: 'cleaning' });
    } else if (status === 'cancelled') {
        await HmsRoom.findByIdAndUpdate(reservation.roomId, { status: 'available' });
    }
    
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteReservation = async (req, res) => {
  try {
    await HmsReservation.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    res.json({ success: true, message: 'Reservation deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
