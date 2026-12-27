const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingCode: String,
  userId: String,
  customerName: String,
  customerEmail: String,
  from: String,
  to: String,
  seat: { type: String, default: 'General boarding (no seat)' },
  date: String,
  time: String,
  passengers: Number,
  fare: Number,
  status: { type: String, default: 'CONFIRMED' },       // CONFIRMED, CANCELLED or USED
  paymentStatus: { type: String, default: 'UNPAID' },   // UNPAID or PAID
  paidAt: Date,
  usedAt: Date,
  bookedAt: Date,
  validFrom: Date,
  validUntil: Date
});

module.exports = mongoose.model('Booking', bookingSchema);