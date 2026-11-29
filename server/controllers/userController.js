const User = require('../models/userModel');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

exports.getAll = catchAsync(async (req, res) => {
  const users = await User.find().select('name email role createdAt').sort('name _id');
  res.json({ status: 'success', data: { users } });
});

exports.updateRole = catchAsync(async (req, res) => {
  const role = req.body?.role;
  if (!['user', 'guide', 'admin'].includes(role)) throw new AppError('Role must be user, guide, or admin', 400);
  const user = await User.findByIdAndUpdate(req.params.id, { $set: { role } }, { new: true, runValidators: true })
    .select('name email role');
  if (!user) throw new AppError('User not found', 404);
  res.json({ status: 'success', data: { user } });
});
