const mongoose = require('mongoose');

const hmsBillingSchema = new mongoose.Schema({
  reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsReservation', required: true },
  roomCharges: { type: Number, required: true },
  extraCharges: [{
    description: { type: String },
    amount: { type: Number },
  }],
  discount: { type: Number, default: 0 },
  taxRate: { type: Number, default: 10 }, // percentage
  subTotal: { type: Number },
  taxAmount: { type: Number },
  totalAmount: { type: Number },
  amountPaid: { type: Number, default: 0 },
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'refunded'],
    default: 'pending',
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'online', 'bank_transfer'],
    default: 'cash',
  },
  notes: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsUser' },
}, { timestamps: true, collection: 'hms_billing' });

module.exports = mongoose.model('HmsBilling', hmsBillingSchema);
