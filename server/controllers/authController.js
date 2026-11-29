const bcrypt = require('bcryptjs');
const events = require('../utils/events');
const User = require('../models/userModel');
const { signAccess, signRefresh, verifyRefresh, hashRefresh, setRefreshCookie, clearRefreshCookie } = require('../utils/tokens');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

function publicUser(user) {
  // An explicit response shape also protects documents returned directly from create().
  return { _id: user.id, name: user.name, email: user.email, role: user.role };
}

async function startSession(user, res, status) {
  const token = signRefresh(user.id);
  await User.updateOne({ _id: user.id }, { $set: { refreshTokenHash: hashRefresh(token) } });
  setRefreshCookie(res, token);
  sendSession(res, user, status);
}

function sendSession(res, user, status = 200) {
  res.status(status).json({ status: 'success', data: { user: publicUser(user), accessToken: signAccess(user) } });
}

exports.register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body || {};
  if ([name, email, password].some((value) => typeof value !== 'string')) {
    throw new AppError('Name, email, and password must be strings', 400);
  }
  if (password.length < 8) throw new AppError('Password must be at least 8 characters', 400);
  const user = await User.create({ name, email, password });
  await startSession(user, res, 201);
  events.emit('user:registered', { userId: user.id });
});

exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || bcrypt.truncates(password)) throw new AppError('Incorrect email or password', 401);
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !await user.correctPassword(password)) throw new AppError('Incorrect email or password', 401);
  await startSession(user, res);
  events.emit('user:login', { userId: user.id });
});

exports.me = (req, res) => res.json({ status: 'success', data: { user: publicUser(req.user) } });

exports.refresh = catchAsync(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) throw new AppError('Refresh cookie is missing', 401);

  let claims;
  try {
    claims = verifyRefresh(token);
  } catch (error) {
    clearRefreshCookie(res);
    throw error;
  }

  const nextToken = signRefresh(claims.id);
  // Compare and replace in one database operation so only one request can rotate a given token.
  const user = await User.findOneAndUpdate(
    { _id: claims.id, refreshTokenHash: hashRefresh(token) },
    { $set: { refreshTokenHash: hashRefresh(nextToken) } },
    { new: true, runValidators: true },
  );
  if (!user) {
    await User.updateOne({ _id: claims.id }, { $unset: { refreshTokenHash: 1 } });
    clearRefreshCookie(res);
    throw new AppError('Refresh token was already used or revoked. Sign in again.', 401);
  }

  setRefreshCookie(res, nextToken);
  sendSession(res, user);
});

exports.logout = catchAsync(async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $unset: { refreshTokenHash: 1 } });
  clearRefreshCookie(res);
  res.status(204).end();
});


