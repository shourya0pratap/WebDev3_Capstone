const os = require('node:os');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const config = require('./config');
const requestTime = require('./middlewares/requestTime');
const errorHandler = require('./middlewares/errorHandler');
const AppError = require('./utils/AppError');

const app = express();
app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
if (config.nodeEnv === 'development') app.use(morgan('dev'));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(requestTime);

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'success', uptime: process.uptime(), platform: os.platform(), freeMem: os.freemem() });
});

app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/tours', require('./routes/tourRoutes'));

app.use('/api/v1/reviews', require('./routes/reviewRoutes'));
app.use('/api/v1/users', require('./routes/userRoutes'));

app.use((req, res, next) => next(new AppError('Route not found', 404)));
app.use(errorHandler);

module.exports = app;



