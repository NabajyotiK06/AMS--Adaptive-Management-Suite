const mongoose = require('mongoose');

const hmsHousekeepingSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsRoom', required: true },
  assignedTo: { type: String, default: '' }, // staff name
  status: { type: String, enum: ['pending', 'in-progress', 'done'], default: 'pending' },
  priority: { type: String, enum: ['low', 'normal', 'urgent'], default: 'normal' },
  notes: { type: String, default: '' },
  scheduledDate: { type: Date, default: Date.now },
  completedAt: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsUser' },
}, { timestamps: true, collection: 'hms_housekeeping' });

module.exports = mongoose.model('HmsHousekeeping', hmsHousekeepingSchema);
