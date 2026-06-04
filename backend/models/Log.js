const mongoose = require('mongoose');

const LogSchema = new mongoose.Schema({

    deviceId: String,
    hostname: String,

    event: String,
    severity: String,
    user: String,
    ip: String,

    timestamp: Date

});

module.exports =
  mongoose.model(
    'Log',
    LogSchema
  );