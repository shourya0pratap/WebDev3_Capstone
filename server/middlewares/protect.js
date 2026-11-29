const User = require('../models/userModel');
const { verifyAccess } = require('../utils/tokens');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

module.exports = catchAsync(async (req, res, next) => {
  const match = req.get('Authorization')?.match(/^Bearer (\S+)$/i);
  if (!match) throw new AppError('Sign in to continue', 401);

  const { id, iat } = verifyAccess(match[1]);
  const user = await User.findById(id);
  if (!user || user.changedPasswordAfter(iat)) throw new AppError('Sign in again', 401);

  // Use the database role so role changes take effect on the next request.
  req.user = user;
  next();
});
