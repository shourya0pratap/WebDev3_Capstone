const mongoose = require('mongoose');
const Tour = require('./tourModel');

const reviewSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true, maxlength: 500 },
  rating: { type: Number, required: true, min: 1, max: 5 },
  tour: { type: mongoose.Schema.Types.ObjectId, ref: 'Tour', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

reviewSchema.index({ tour: 1, user: 1 }, { unique: true });

reviewSchema.statics.calcAverageRatings = async function (tourId) {
  // Retry if a concurrent recalculation updated the tour while we were aggregating.
  while (true) {
    const tour = await Tour.findById(tourId).select('__v').lean();
    if (!tour) return;
    const [stats] = await this.aggregate([
      { $match: { tour: tourId } },
      { $group: { _id: '$tour', average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    const result = await Tour.updateOne(
      { _id: tourId, __v: tour.__v },
      { $set: { ratingsAverage: stats?.average ?? 4.5, ratingsQuantity: stats?.count ?? 0 }, $inc: { __v: 1 } },
      { runValidators: true },
    );
    if (result.matchedCount) return;
  }
};

reviewSchema.post('save', async function (review) {
  await review.constructor.calcAverageRatings(review.tour);
});

reviewSchema.post(['findOneAndUpdate', 'findOneAndDelete'], async function (review) {
  if (review) await this.model.calcAverageRatings(review.tour);
});

module.exports = mongoose.model('Review', reviewSchema);
