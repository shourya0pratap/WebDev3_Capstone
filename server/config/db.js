const mongoose = require('mongoose');
const config = require('./index');

module.exports = () => mongoose.connect(config.mongoUri);
