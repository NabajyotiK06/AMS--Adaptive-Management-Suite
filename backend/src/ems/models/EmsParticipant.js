const mongoose = require('mongoose');

const emsParticipantSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsEvent', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsUser' },
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsTicket' },
  participantId: { type: String, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, default: '' },
  ticketType: { type: String, default: 'General' },
  checkInStatus: { type: Boolean, default: false },
  checkInTime: { type: Date },
  notes: { type: String, default: '' },
}, { timestamps: true, collection: 'ems_participants' });

module.exports = mongoose.model('EmsParticipant', emsParticipantSchema);
