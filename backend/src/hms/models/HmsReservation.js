const mongoose = require('mongoose');

const hmsReservationSchema = new mongoose.Schema({
  guestId: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsGuest', required: true },
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsRoom', required: true },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled'],
    default: 'pending',
  },
  adults: { type: Number, default: 1 },
  children: { type: Number, default: 0 },
  totalNights: { type: Number },
  totalAmount: { type: Number },
  notes: { type: String, default: '' },
  specialRequests: { type: String, default: '' },
  paymentMode: { type: String, enum: ['cash', 'card', 'upi', 'online', 'other'], default: 'cash' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'partially_paid'], default: 'pending' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsUser' },
}, { timestamps: true, collection: 'hms_reservations' });

// Calculate total nights before save
hmsReservationSchema.pre('save', function (next) {
  if (this.checkIn && this.checkOut) {
    const diffTime = Math.abs(new Date(this.checkOut) - new Date(this.checkIn));
    this.totalNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  next();
});

module.exports = mongoose.model('HmsReservation', hmsReservationSchema);
