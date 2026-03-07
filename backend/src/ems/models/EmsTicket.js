const mongoose = require('mongoose');

const emsTicketSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsEvent', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsUser' },
  type: { type: String, required: true, trim: true }, // e.g., "General", "VIP", "Early Bird"
  price: { type: Number, required: true, min: 0 },
  totalQty: { type: Number, required: true, min: 1 },
  soldQty: { type: Number, default: 0 },
  description: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, collection: 'ems_tickets' });

emsTicketSchema.virtual('availableQty').get(function () {
  return this.totalQty - this.soldQty;
});

module.exports = mongoose.model('EmsTicket', emsTicketSchema);
