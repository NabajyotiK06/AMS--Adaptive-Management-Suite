const HmsRoom = require('../models/HmsRoom');

exports.getRooms = async (req, res) => {
  try {
    const { status, type, search } = req.query;
    const query = { createdBy: req.user._id };
    if (status) query.status = status;
    if (type) query.type = type;
    if (search) query.roomNumber = { $regex: search, $options: 'i' };

    const rooms = await HmsRoom.find(query).sort('floor roomNumber');
    res.json({ success: true, rooms });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getRoom = async (req, res) => {
  try {
    const room = await HmsRoom.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createRoom = async (req, res) => {
  try {
    const existing = await HmsRoom.findOne({ roomNumber: req.body.roomNumber, createdBy: req.user._id });
    if (existing) return res.status(400).json({ success: false, message: 'Room number already exists.' });
    const room = await HmsRoom.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateRoom = async (req, res) => {
  try {
    const room = await HmsRoom.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      req.body, { new: true, runValidators: true }
    );
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateRoomStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const room = await HmsRoom.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      { status }, { new: true }
    );
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteRoom = async (req, res) => {
  try {
    const room = await HmsRoom.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    res.json({ success: true, message: 'Room deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
