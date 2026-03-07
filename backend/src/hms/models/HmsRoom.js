const mongoose = require('mongoose');

const hmsRoomSchema = new mongoose.Schema({
  roomNumber: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['single', 'double', 'twin', 'suite', 'deluxe', 'penthouse'],
    required: true,
  },
  floor: { type: Number, default: 1 },
  pricePerNight: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['available', 'occupied', 'maintenance', 'cleaning'],
    default: 'available',
  },
  capacity: { type: Number, default: 2 },
  amenities: [{ type: String }],
  description: { type: String, default: '' },
  images: [{ type: String }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsUser' },
}, { timestamps: true, collection: 'hms_rooms' });

module.exports = mongoose.model('HmsRoom', hmsRoomSchema);
