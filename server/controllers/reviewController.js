const events = require('../utils/events');
const Tour = require('../models/tourModel');
const Review = require('../models/reviewModel');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

async function requireTour(id) {
  if (!await Tour.exists({ _id: id })) throw new AppError('Tour not found', 404);
}

function reviewFields(body = {}) {
  const fields = {};
  if (Object.hasOwn(body, 'text')) fields.text = body.text;
  if (Object.hasOwn(body, 'rating')) fields.rating = body.rating;
  return fields;
}

exports.getForTour = catchAsync(async (req, res) => {
  await requireTour(req.params.tourId);
  const reviews = await Review.find({ tour: req.params.tourId }).sort('-createdAt').populate('user', 'name');
  res.json({ status: 'success', data: { reviews } });
});

exports.create = catchAsync(async (req, res) => {
  const tour = req.params.tourId;
  await requireTour(tour);
  const review = await Review.create({ ...reviewFields(req.body), tour, user: req.user.id });
  await review.populate('user', 'name');
  events.emit('review:created', { reviewId: review.id, tourId: tour, userId: req.user.id });
  res.status(201).json({ status: 'success', data: { review } });
});

exports.checkOwner = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError('Review not found', 404);
  // The author is fixed on creation, so the ownership check also holds during the later write.
  if (req.user.role !== 'admin' && !review.user.equals(req.user._id)) {
    throw new AppError('Only the author or an admin can change this review', 403);
  }
  next();
});

exports.update = catchAsync(async (req, res) => {
  const changes = reviewFields(req.body);
  if (!Object.keys(changes).length) throw new AppError('Provide text or rating', 400);
  const review = await Review.findByIdAndUpdate(req.params.id, { $set: changes }, { new: true, runValidators: true });
  if (!review) throw new AppError('Review not found', 404);
  res.json({ status: 'success', data: { review } });
});

exports.remove = catchAsync(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new AppError('Review not found', 404);
  res.status(204).end();
});

