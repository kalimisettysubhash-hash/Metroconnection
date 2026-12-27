const Station = require('../models/stationModel');
const Booking = require('../models/Booking');
const User = require('../models/Users'); // same name as authController.js uses
const bookView = require('../views/bookView');
const myBookingsView = require('../views/myBookingsView');
const ticketView = require('../views/ticketView');
const reportService = require('../services/reportService');
const { buildValidity } = require('../utils/datetime');
const crypto = require('crypto');
const QRCode = require('qrcode');
const scanView = require('../views/scanView');
// ---------- Helpers ----------

// Escape special symbols so they count as normal text
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Build the search filter from the address (?status=, ?date=, ?from=, ?to=)
const buildFilter = (query) => {
  const filter = {};

  if (query.status) filter.status = String(query.status);
  if (query.date) filter.date = String(query.date);
  if (query.from) filter.from = new RegExp(escapeRegex(String(query.from)), 'i');
  if (query.to) filter.to = new RegExp(escapeRegex(String(query.to)), 'i');

  return filter;
};

// ---------- Customer pages ----------

exports.showForm = (req, res) => res.send(bookView(Station.getAll()));

exports.create = async (req, res) => {
  const { from, to, date, time, passengers } = req.body;
  const count = Number(passengers);

  // 1. Find the two stations
  const stations = Station.getAll();
  const source = stations.find((s) => s.station_id === Number(from));
  const destination = stations.find((s) => s.station_id === Number(to));

  // 2. Check the input format
  if (
    !source || !destination ||
    source.station_id === destination.station_id ||
    !Number.isInteger(count) || count < 1 || count > 6 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(time || '')
  ) {
    return res.status(400).send('Invalid details. <a href="/book">Try again</a>');
  }

  // 3. Work out validity and check it is in the future
  const { validFrom, validUntil } = buildValidity(date, time);
  if (isNaN(validFrom) || validFrom <= new Date()) {
    return res.status(400).send('Choose a departure time in the future. <a href="/book">Try again</a>');
  }

  // 4. Calculate the fare on the server
  const rule = Station.getFare(source.zone, destination.zone);
  if (!rule) return res.status(404).send('Fare not found');

  // 5. Get the customer's details
  const customer = await User.findById(req.user.id);

  // 6. Save the booking
  const booking = await Booking.create({
    bookingCode: 'MC-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    userId: req.user.id,
    customerName: customer?.name,
    customerEmail: customer?.email,
    from: source.station_name,
    to: destination.station_name,
    seat: 'General boarding (no seat)',
    date,
    time,
    passengers: count,
    fare: rule.base_fare * count,
    bookedAt: new Date(),
    validFrom,
    validUntil,
  });

  // 7. Show the ticket
  res.redirect(`/ticket/${booking.bookingCode}`);
};

// /my-bookings → only the logged-in customer's bookings, newest first
exports.myBookings = async (req, res) => {
  const bookings = await Booking.find({ userId: req.user.id }).sort({ _id: -1 });
  res.send(myBookingsView(bookings));
};

// /my-bookings/:code/cancel → cancel your own confirmed booking
exports.cancel = async (req, res) => {
  const booking = await Booking.findOne({
    bookingCode: req.params.code,
    userId: req.user.id,
  });

  if (!booking) {
    return res.status(404).send('Booking not found');
  }

  if (booking.status === 'USED') {
  return res.status(409).send('This ticket has already been used and cannot be cancelled');
}

  if (booking.status === 'CANCELLED') {
    return res.status(409).send('Already cancelled');
  }

  if (booking.validUntil && new Date() > booking.validUntil) {
  return res.status(409).send('This ticket has expired and cannot be cancelled');
}
  booking.status = 'CANCELLED';
  await booking.save();
  res.redirect('/my-bookings');
};

// ---------- Admin pages ----------

// /admin/bookings → paginated JSON list, with optional filters
exports.allBookings = async (req, res) => {
  const filter = buildFilter(req.query);

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);

  const bookings = await Booking.find(filter)
    .sort({ _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  const total = await Booking.countDocuments(filter);

  res.json({ page, limit, total, bookings });
};

// /admin/report → saves bookings.csv with streams, then downloads it
exports.downloadReport = async (req, res) => {
  const bookings = await Booking.find().sort({ _id: -1 });
  const file = await reportService.writeBookingReport(bookings);
  res.download(file);
};

// PATCH /api/admin/bookings/:code/status → admin changes a booking's status
exports.updateStatus = async (req, res) => {
  const status = String(req.body.status);
  if (!['CONFIRMED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  const booking = await Booking.findOneAndUpdate(
    { bookingCode: req.params.code },
    { status },
    { new: true }
  );
  if (!booking) return res.status(404).json({ message: 'Booking not found' });

  res.json(booking);
};

// GET /api/tickets/:code → owner or admin only
exports.getTicket = async (req, res) => {
  const booking = await Booking.findOne({ bookingCode: req.params.code });

  // Hide other people's tickets as "not found"
  if (!booking || (booking.userId !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).json({ message: 'Ticket not found' });
  }

  res.json(booking);
};

// GET /ticket/:code → the ticket page (owner or admin only)
exports.showTicket = async (req, res) => {
  const booking = await Booking.findOne({ bookingCode: req.params.code });

  if (!booking || (booking.userId !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).send('Ticket not found');
  }

  // The QR holds only the booking code, not personal data
  const qr = await QRCode.toDataURL(booking.bookingCode, { width: 200, margin: 1 });
  res.send(ticketView(booking, qr));
};

// POST /ticket/:code/pay → simulated payment (owner only)
exports.payTicket = async (req, res) => {
  const booking = await Booking.findOne({ bookingCode: req.params.code, userId: req.user.id });
  if (!booking) return res.status(404).send('Booking not found');

  if (booking.status !== 'CONFIRMED') {
    return res.status(409).send('This booking cannot be paid');
  }
  if (booking.validUntil && new Date() > booking.validUntil) {
    return res.status(409).send('This ticket has expired and cannot be paid');
  }

  if (booking.paymentStatus !== 'PAID') {
    booking.paymentStatus = 'PAID';
    booking.paidAt = new Date();
    await booking.save();
  }
  res.redirect(`/ticket/${booking.bookingCode}`);
};

// GET /admin/scan → scanner page (admin only)
exports.showScan = (req, res) => res.send(scanView());

// Decide if a ticket can be admitted right now
function checkTicket(booking) {
  if (!booking) return { ok: false, text: 'NOT FOUND' };
  if (booking.status === 'CANCELLED') return { ok: false, text: 'CANCELLED' };
  if (booking.status === 'USED') return { ok: false, text: 'ALREADY USED' };
  if (booking.paymentStatus !== 'PAID') return { ok: false, text: 'NOT PAID' };
  if (!booking.validFrom || !booking.validUntil) return { ok: false, text: 'NO VALIDITY DATES' };

  const now = new Date();
  if (now < booking.validFrom) return { ok: false, text: 'NOT YET VALID' };
  if (now > booking.validUntil) return { ok: false, text: 'EXPIRED' };
  return { ok: true, text: 'VALID - ADMITTED' };
}

// POST /api/admin/scan → check a code and mark it USED if valid (admin only)
exports.scanTicket = async (req, res) => {
  const code = String(req.body.code || '').trim();
  const booking = code ? await Booking.findOne({ bookingCode: code }) : null;
  const check = checkTicket(booking);

  if (check.ok) {
    booking.status = 'USED';
    booking.usedAt = new Date();
    await booking.save();
  }

  res.json({
    valid: check.ok,
    result: check.text,
    booking: booking ? {
      bookingCode: booking.bookingCode,
      from: booking.from,
      to: booking.to,
      date: booking.date,
      time: booking.time,
      passengers: booking.passengers
    } : null
  });
};