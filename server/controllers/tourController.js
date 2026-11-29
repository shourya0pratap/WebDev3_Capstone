const Tour = require('../models/tourModel');
const Review = require('../models/reviewModel');
const APIFeatures = require('../utils/APIFeatures');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const editableFields = ['name', 'price', 'priceDiscount', 'difficulty', 'duration', 'maxGroupSize', 'summary', 'description', 'startDates', 'guides'];

function tourFields(body) {
  const data = Object.fromEntries(editableFields.filter((key) => Object.hasOwn(body || {}, key)).map((key) => [key, body[key]]));
  if (!Object.keys(data).length) throw new AppError('Provide at least one tour field', 400);
  return data;
}

exports.getAll = catchAsync(async (req, res) => {
  const features = new APIFeatures(req.query);
  const [tours, total] = await Promise.all([
    features.apply(Tour.find(features.filter)),
    Tour.countDocuments(features.filter),
  ]);
  res.json({ status: 'success', data: { tours, page: features.page, limit: features.limit, total } });
});

exports.topRated = (req, res, next) => {
  Object.assign(req.query, { sort: '-ratingsAverage,-ratingsQuantity', limit: '5', page: '1' });
  next();
};

exports.getStats = catchAsync(async (req, res) => {
  const stats = await Tour.aggregate([
    { $match: { ratingsAverage: { $gte: 1 } } },
    { $group: {
      _id: '$difficulty', count: { $sum: 1 }, avgPrice: { $avg: '$price' },
      minPrice: { $min: '$price' }, maxPrice: { $max: '$price' }, avgRating: { $avg: '$ratingsAverage' },
    } },
    { $sort: { avgPrice: 1, _id: 1 } },
  ]);
  res.json({ status: 'success', data: { stats } });
});

exports.getOne = catchAsync(async (req, res) => {
  const tour = await Tour.findById(req.params.id).select('-__v').populate({
    path: 'reviews',
    select: '-__v',
    populate: { path: 'user', select: 'name' },
  });
  if (!tour) throw new AppError('Tour not found', 404);
  res.json({ status: 'success', data: { tour } });
});

exports.create = catchAsync(async (req, res) => {
  const tour = await Tour.create(tourFields(req.body));
  res.status(201).json({ status: 'success', data: { tour } });
});

exports.update = catchAsync(async (req, res) => {
  const tour = await Tour.findById(req.params.id);
  if (!tour) throw new AppError('Tour not found', 404);
  tour.set(tourFields(req.body));
  // Document validation compares the effective price and discount. Saving also regenerates the slug.
  try {
    await tour.save({ validateModifiedOnly: false });
  } catch (error) {
    if (error.name === 'VersionError') throw new AppError('Tour changed, retry the update', 409);
    throw error;
  }
  res.json({ status: 'success', data: { tour } });
});

exports.remove = catchAsync(async (req, res) => {
  const tour = await Tour.findByIdAndDelete(req.params.id);
  if (!tour) throw new AppError('Tour not found', 404);
  await Review.deleteMany({ tour: tour._id });
  res.status(204).end();
});
