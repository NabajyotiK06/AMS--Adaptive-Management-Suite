const mongoose = require('mongoose');

const hmsGuestSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true },
  idType: { type: String, enum: ['passport', 'national_id', 'drivers_license', 'other'], default: 'national_id' },
  idNumber: { type: String, default: '' },
  address: { type: String, default: '' },
  nationality: { type: String, default: '' },
  notes: { type: String, default: '' },
  totalStays: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsUser' },
}, { timestamps: true, collection: 'hms_guests' });

module.exports = mongoose.model('HmsGuest', hmsGuestSchema);
