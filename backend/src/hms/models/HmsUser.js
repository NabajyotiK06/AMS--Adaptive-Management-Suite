const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const hmsUserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['owner', 'staff', 'receptionist'], default: 'owner' },
  hotelName: { type: String, required: true, trim: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'HmsUser' },
  logo: { type: String, default: '' },
  avatar: { type: String, default: '' },
}, { timestamps: true, collection: 'hms_users' });

hmsUserSchema.pre('save', async function (next) {
  if (this.role === 'owner' && !this.ownerId) {
    this.ownerId = this._id;
  }
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

hmsUserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

hmsUserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('HmsUser', hmsUserSchema);
