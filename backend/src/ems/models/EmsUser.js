const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const emsUserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['owner', 'manager', 'staff'], default: 'owner' },
  organizationName: { type: String, required: true, trim: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmsUser' },
  logo: { type: String, default: '' },
  avatar: { type: String, default: '' },
}, { timestamps: true, collection: 'ems_users' });

// Hash password before save
emsUserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Set ownerId to self if owner
emsUserSchema.pre('save', function (next) {
  if (this.role === 'owner' && !this.ownerId) {
    this.ownerId = this._id;
  }
  next();
});

// Compare password
emsUserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Remove password from response
emsUserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('EmsUser', emsUserSchema);
