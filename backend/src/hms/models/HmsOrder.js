const mongoose = require('mongoose');

const hmsOrderSchema = new mongoose.Schema({
  reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsReservation', required: true },
  guestId: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsGuest', required: true },
  items: [{
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, default: 1 }
  }],
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'delivered', 'cancelled'], default: 'pending' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsUser' },
}, { timestamps: true, collection: 'hms_orders' });

module.exports = mongoose.model('HmsOrder', hmsOrderSchema);
