const mongoose = require('mongoose');

const emsEventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, default: 'General' },
  date: { type: Date, required: true },
  endDate: { type: Date },
  location: { type: String, required: true },
  venue: { type: String },
  capacity: { type: Number, required: true, min: 1 },
  registeredCount: { type: Number, default: 0 },
  coverImage: { type: String, default: '' },
  status: {
    type: String,
    enum: ['draft', 'published', 'cancelled', 'completed'],
    default: 'draft',
  },
  isFeatured: { type: Boolean, default: false },
  tags: [{ type: String }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsUser', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsUser', required: true },
}, { timestamps: true, collection: 'ems_events' });

module.exports = mongoose.model('EmsEvent', emsEventSchema);
