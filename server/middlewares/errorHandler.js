const config = require('../config');
const AppError = require('../utils/AppError');

module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  let mapped = error;
  if (error.type === 'entity.parse.failed') {
    mapped = new AppError('Request body must contain valid JSON', 400);
  } else if (error.name === 'CastError') {
    mapped = new AppError(`Invalid ${error.path}`, 400);
  } else if (error.name === 'ValidationError') {
    mapped = new AppError(Object.values(error.errors).map((item) => item.message).join('. '), 400);
  } else if (error.code === 11000) {
    mapped = new AppError(`A record already exists with that ${Object.keys(error.keyPattern || {}).join(', ') || 'value'}`, 409);
  } else if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
    mapped = new AppError('Invalid or expired token', 401);
  }

  const code = mapped.statusCode || mapped.status || 500;
  const development = config.nodeEnv === 'development';
  res.status(code).json({
    status: code >= 500 ? 'error' : 'fail',
    message: code >= 500 && !development ? 'Something went wrong' : mapped.message,
    ...(development && { stack: mapped.stack }),
  });
};

