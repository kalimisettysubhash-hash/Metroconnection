const mongoose = require('mongoose');

module.exports = mongoose.model('Bookings', {
  bookingCode: String,
  userId: String,
  from: String,
  to: String,
  date: String,
  passengers: Number,
  fare: Number,
  status: { type: String, default: 'CONFIRMED' }
});