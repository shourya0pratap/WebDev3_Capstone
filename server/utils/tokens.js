const jwt = require('jsonwebtoken');
const { createHash, randomUUID } = require('node:crypto');
const config = require('../config');

exports.signAccess = ({ id, role }) => jwt.sign({ id, role }, config.jwtAccessSecret, { expiresIn: '15m' });
exports.verifyAccess = (token) => jwt.verify(token, config.jwtAccessSecret, { algorithms: ['HS256'] });

// A unique JWT ID makes rotations distinct even when both tokens are signed in the same second.
exports.signRefresh = (id) => jwt.sign({ id }, config.jwtRefreshSecret, { expiresIn: '7d', jwtid: randomUUID() });
exports.verifyRefresh = (token) => jwt.verify(token, config.jwtRefreshSecret, { algorithms: ['HS256'] });
exports.hashRefresh = (token) => createHash('sha256').update(token).digest('hex');

const cookieOptions = { httpOnly: true, secure: config.nodeEnv === 'production', sameSite: 'lax', path: '/api/v1/auth' };
exports.setRefreshCookie = (res, token) => res.cookie('refreshToken', token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
exports.clearRefreshCookie = (res) => res.clearCookie('refreshToken', cookieOptions);
