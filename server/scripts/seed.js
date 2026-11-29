const mongoose = require('mongoose');
const User = require('../models/userModel');
const Tour = require('../models/tourModel');
const Review = require('../models/reviewModel');
const users = require('./data/users.json');
const tours = require('./data/tours.json');
const reviews = require('./data/reviews.json');

const demoPassword = 'TripTrackDemo2026!'; // Public credential for development fixtures.
const userIds = users.map(({ id }) => id);
const tourIds = tours.map(({ id }) => id);

async function removeFixtures() {
  const affectedTours = await Review.distinct('tour', { user: { $in: userIds }, tour: { $nin: tourIds } });
  await Review.deleteMany({ $or: [{ tour: { $in: tourIds } }, { user: { $in: userIds } }] });
  await Tour.deleteMany({ _id: { $in: tourIds } });
  await User.deleteMany({ _id: { $in: userIds } });
  for (const tourId of affectedTours) await Review.calcAverageRatings(tourId);
}

async function importFixtures() {
  for (const { id, ...fields } of users) {
    if (!await User.exists({ _id: id })) await User.create({ _id: id, ...fields, password: demoPassword });
  }
  for (const { id, ...fields } of tours) {
    if (!await Tour.exists({ _id: id })) await Tour.create({ _id: id, ...fields });
  }
  for (const review of reviews) {
    if (!await Review.exists({ tour: review.tour, user: review.user })) await Review.create(review);
  }
  console.log('Demo fixture credentials (for newly seeded accounts):');
  for (const { email, role } of users) console.log(`${role}: ${email} / ${demoPassword}`);
}

async function main() {
  const [action, ...extra] = process.argv.slice(2);
  if (extra.length || !['--import', '--delete'].includes(action)) {
    throw new Error('Usage: node scripts/seed.js --import | --delete');
  }
  const config = require('../config');
  if (config.nodeEnv === 'production') throw new Error('Run the demo seed script against a development database');
  await require('../config/db')();
  await Promise.all([User.init(), Tour.init(), Review.init()]);
  if (action === '--import') await importFixtures();
  else {
    await removeFixtures();
    console.log('Demo fixtures removed');
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
  process.exit(process.exitCode || 0);
});

