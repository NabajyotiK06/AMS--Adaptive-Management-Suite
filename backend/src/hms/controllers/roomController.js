const HmsRoom = require('../models/HmsRoom');
const HmsReservation = require('../models/HmsReservation');

const getOwnerId = (user) => user.ownerId || user._id;

exports.getRooms = async (req, res) => {
  try {
    const { status, type, search, checkIn, checkOut } = req.query;
    const ownerId = getOwnerId(req.user);
    const query = { createdBy: ownerId };
    
    // Default status filter if provided
    if (status) query.status = status;
    if (type) query.type = type;
    if (search) query.roomNumber = { $regex: search, $options: 'i' };

    // Date-based availability filtering
    if (checkIn && checkOut) {
      const inDate = new Date(checkIn);
      const outDate = new Date(checkOut);
      
      // Find reservations that overlap with the requested dates
      // Overlap condition: existing.checkIn < req.checkOut AND existing.checkOut > req.checkIn
      const overlappingReservations = await HmsReservation.find({
        createdBy: ownerId,
        status: { $in: ['pending', 'confirmed', 'checked-in'] },
        $and: [
          { checkIn: { $lt: outDate } },
          { checkOut: { $gt: inDate } }
        ]
      });

      const bookedRoomIds = overlappingReservations.map(res => res.roomId);
      
      // Filter out booked rooms
      if (bookedRoomIds.length > 0) {
        query._id = { $nin: bookedRoomIds };
      }
      
      // When doing a strict date search, we usually want to ignore the basic 'status=available' filter 
      // because a room marked 'occupied' today might be free next week.
      // E.g., if the user ONLY wants active 'available' they can still pass it, 
      // but usually we clear it for future availability checks on the frontend.
    }

    const rooms = await HmsRoom.find(query).sort('floor roomNumber');
    res.json({ success: true, rooms });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getRoom = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const room = await HmsRoom.findOne({ _id: req.params.id, createdBy: ownerId });
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createRoom = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const existing = await HmsRoom.findOne({ roomNumber: req.body.roomNumber, createdBy: ownerId });
    if (existing) return res.status(400).json({ success: false, message: 'Room number already exists.' });
    const room = await HmsRoom.create({ ...req.body, createdBy: ownerId });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.status(201).json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createRoomsBulk = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const { roomNumbers, ...commonDetails } = req.body;
    if (!roomNumbers) return res.status(400).json({ success: false, message: 'Room numbers are required.' });

    let finalNumbers = [];
    const segments = roomNumbers.split(',').map(s => s.trim()).filter(s => s);

    for (const segment of segments) {
      if (segment.includes('-')) {
        const [startPart, endPart] = segment.split('-').map(s => s.trim());
        // Simple numeric range: 101-110
        const start = parseInt(startPart);
        const end = parseInt(endPart);
        
        if (!isNaN(start) && !isNaN(end)) {
          const s = Math.min(start, end);
          const e = Math.max(start, end);
          for (let i = s; i <= e; i++) {
            finalNumbers.push(i.toString());
          }
        } else {
          finalNumbers.push(segment); // Fallback if range parsing fails
        }
      } else {
        finalNumbers.push(segment);
      }
    }

    // De-duplicate
    finalNumbers = [...new Set(finalNumbers)];

    // Check existing
    const existing = await HmsRoom.find({ 
      roomNumber: { $in: finalNumbers }, 
      createdBy: ownerId 
    });
    const existingNumbers = existing.map(r => r.roomNumber);
    const toCreate = finalNumbers.filter(num => !existingNumbers.includes(num));

    if (toCreate.length === 0) {
      return res.status(400).json({ success: false, message: 'All specified room numbers already exist.' });
    }

    const created = await HmsRoom.insertMany(
      toCreate.map(roomNumber => ({ ...commonDetails, roomNumber, createdBy: ownerId }))
    );

    res.status(201).json({ 
      success: true, 
      message: `Successfully created ${created.length} rooms.`,
      createdCount: created.length,
      skipped: existingNumbers
    });
    
    if (created.length > 0) {
      req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateRoom = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const room = await HmsRoom.findOneAndUpdate(
      { _id: req.params.id, createdBy: ownerId },
      req.body, { new: true, runValidators: true }
    );
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateRoomStatus = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const { status } = req.body;
    const room = await HmsRoom.findOneAndUpdate(
      { _id: req.params.id, createdBy: ownerId },
      { status }, { new: true }
    );
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteRoom = async (req, res) => {
  try {
    const ownerId = getOwnerId(req.user);
    const room = await HmsRoom.findOneAndDelete({ _id: req.params.id, createdBy: ownerId });
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    req.app.get('io')?.to(`hms_${ownerId}`).emit('hms_sync');
    res.json({ success: true, message: 'Room deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
