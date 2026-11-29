const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['user', 'guide', 'admin'], default: 'user' },
  refreshTokenHash: { type: String, select: false },
  passwordChangedAt: Date,
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  if (bcrypt.truncates(this.password)) throw new AppError('Password must be at most 72 UTF-8 bytes', 400);
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

userSchema.methods.correctPassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.changedPasswordAfter = function (jwtIat) {
  return Boolean(this.passwordChangedAt && Math.floor(this.passwordChangedAt.getTime() / 1000) > jwtIat);
};

module.exports = mongoose.model('User', userSchema);
