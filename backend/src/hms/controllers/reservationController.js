const HmsReservation = require('../models/HmsReservation');
const HmsRoom = require('../models/HmsRoom');
const HmsGuest = require('../models/HmsGuest');

const getOwnerId = (user) => user.ownerId || user._id;

exports.getReservations = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = { createdBy: ownerId };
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
    const ownerId = getOwnerId(req.user);
    const reservation = await HmsReservation.findOne({ _id: req.params.id, createdBy: ownerId })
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
    const ownerId = getOwnerId(req.user);
    const { 
      roomId, checkIn, checkOut, 
      guestName, guestEmail, guestPhone, 
      guestNationality, guestIdType, guestIdNumber, guestAddress 
    } = req.body;

    // 1. Find or create guest
    let guest = await HmsGuest.findOne({ email: guestEmail.toLowerCase(), createdBy: ownerId });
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
        createdBy: ownerId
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
      createdBy: ownerId 
    });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.status(201).json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateReservation = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: ownerId },
      req.body, { new: true }
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found.' });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.checkIn = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: ownerId, status: 'confirmed' },
      { status: 'checked-in' }, { new: true }
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found or not confirmed.' });
    await HmsRoom.findByIdAndUpdate(reservation.roomId, { status: 'occupied' });
    // Increment guest stays
    await HmsGuest.findByIdAndUpdate(reservation.guestId, { $inc: { totalStays: 1 } });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.checkOut = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: ownerId, status: 'checked-in' },
      { status: 'checked-out' }, { new: true }
    );
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found or not checked-in.' });
    await HmsRoom.findByIdAndUpdate(reservation.roomId, { status: 'cleaning' });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateReservationStatus = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const { status } = req.body;
    const reservation = await HmsReservation.findOneAndUpdate(
      { _id: req.params.id, createdBy: ownerId },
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
    
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, reservation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteReservation = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    await HmsReservation.findOneAndDelete({ _id: req.params.id, createdBy: ownerId });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, message: 'Reservation deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
