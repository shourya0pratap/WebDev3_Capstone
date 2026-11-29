const mongoose = require('mongoose');

const tourSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true, minlength: 5, maxlength: 60 },
  slug: String,
  price: { type: Number, required: true, min: 0 },
  priceDiscount: {
    type: Number,
    min: 0,
    validate: {
      validator(value) { return value == null || value < this.price; },
      message: 'Price discount must be below price',
    },
  },
  difficulty: { type: String, enum: ['easy', 'medium', 'difficult'], required: true },
  duration: { type: Number, required: true, min: 1 },
  maxGroupSize: { type: Number, min: 1 },
  summary: { type: String, trim: true },
  description: { type: String, trim: true },
  ratingsAverage: { type: Number, default: 4.5, min: 1, max: 5, set: (value) => Math.round(value * 10) / 10 },
  ratingsQuantity: { type: Number, default: 0, min: 0 },
  startDates: [Date],
  guides: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, {
  timestamps: true,
  optimisticConcurrency: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

tourSchema.index({ price: 1, ratingsAverage: -1 });
tourSchema.index({ slug: 1 }, { unique: true });

tourSchema.virtual('durationWeeks').get(function () {
  return this.duration / 7;
});

// Reviews store the tour ID, so a tour can resolve them without an array of review IDs.
tourSchema.virtual('reviews', { ref: 'Review', localField: '_id', foreignField: 'tour' });

tourSchema.pre('save', function () {
  if (!this.isModified('name')) return;
  this.slug = this.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || this._id.toString();
});

tourSchema.pre(/^find/, function () {
  if (!this.selectedInclusively() || this.projection().guides) {
    this.populate('guides', 'name email role');
  }
});

module.exports = mongoose.model('Tour', tourSchema);


