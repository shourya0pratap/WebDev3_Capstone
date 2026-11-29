// Express 4 needs async rejections forwarded to its error middleware.
module.exports = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
