const express = require('express');
const cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit');
const db = require('./database/db');
const auth = require('./controllers/authController');
const booking = require('./controllers/bookingController');
const station = require('./controllers/stationController');
const protect = require('./middleware/auth');
const isAdmin = require('./middleware/admin');
const route = require('./controllers/routeController');

const app = express();

// Limit login attempts: 10 tries per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: 'Too many attempts, try again later'
});

// Log every request
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

app.use(cookieParser());

// ----- Health and About -----
app.get('/', (req, res) => {
  res.redirect('/login');
});

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'MetroConnect is running' });
});

app.get('/about', (req, res) => {
  res.send('Hey Subhash. Are you ready for your project?');
});

// ----- Register, login, logout, dashboard -----
app.get('/register', (req, res) => {
  res.sendFile('register.html', { root: 'src/views' });
});
app.post('/register', express.urlencoded(), auth.register);

app.get('/login', (req, res) => {
  res.sendFile('login.html', { root: 'src/views' });
});
app.post('/login', loginLimiter, express.urlencoded(), auth.login);

app.get('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/login');
});

app.get('/dashboard', protect, (req, res) => {
  res.sendFile('dashboard.html', { root: 'src/views' });
});

// ----- Forgot and reset password -----
app.get('/forgot', (req, res) => res.send(`
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
  <body class="bg-gray-100 p-6">
    <form method="POST" action="/forgot" class="max-w-sm mx-auto bg-white p-6 rounded-xl shadow space-y-3">
      <h1 class="text-xl font-bold">Forgot Password</h1>
      <input name="email" type="email" placeholder="Email" required class="w-full border rounded p-2">
      <button class="w-full bg-blue-600 text-white rounded p-2">Send Link</button>
    </form>
  </body>`));
app.post('/forgot', express.urlencoded(), auth.forgotPassword);

app.get('/reset/:token', (req, res) => res.send(`
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
  <body class="bg-gray-100 p-6">
    <form method="POST" action="/reset/${req.params.token}" class="max-w-sm mx-auto bg-white p-6 rounded-xl shadow space-y-3">
      <h1 class="text-xl font-bold">New Password</h1>
      <input name="password" type="password" placeholder="New password" required class="w-full border rounded p-2">
      <button class="w-full bg-blue-600 text-white rounded p-2">Save</button>
    </form>
  </body>`));
app.post('/reset/:token', express.urlencoded(), auth.resetPassword);

// ----- Stations API -----
app.get('/api/stations', (req, res) => {
  res.json(db.prepare('SELECT * FROM stations').all());
});

app.get('/api/stations/:id', (req, res) => {
  const found = db.prepare('SELECT * FROM stations WHERE station_id = ?').get(req.params.id);
  if (!found) {
    return res.status(404).json({ message: 'Station not found' });
  }
  res.json(found);
});

// ----- Fare estimate API -----
app.post('/api/fare/estimate', express.json(), (req, res) => {
  const { sourceId, destinationId, passengers } = req.body || {};

  if (
    !Number.isInteger(sourceId) ||
    !Number.isInteger(destinationId) ||
    !Number.isInteger(passengers) ||
    passengers < 1 ||
    passengers > 6 ||
    sourceId === destinationId
  ) {
    return res.status(400).json({ message: 'Invalid input' });
  }

  const findStation = db.prepare('SELECT * FROM stations WHERE station_id = ?');
  const source = findStation.get(sourceId);
  const destination = findStation.get(destinationId);

  if (!source || !destination) {
    return res.status(404).json({ message: 'Station not found' });
  }

  const rule = db.prepare(
    'SELECT * FROM fare_rules WHERE from_zone = ? AND to_zone = ?'
  ).get(
    Math.min(source.zone, destination.zone),
    Math.max(source.zone, destination.zone)
  );

  if (!rule) {
    return res.status(404).json({ message: 'Fare not found' });
  }

  res.json({ totalFare: rule.base_fare * passengers });
});

// ----- Admin: stations and fares -----
app.get('/admin', protect, isAdmin, station.showAdmin);
app.post('/admin/stations', protect, isAdmin, express.urlencoded(), station.add);
app.post('/admin/stations/:id/delete', protect, isAdmin, station.remove);
app.patch('/api/admin/fares/:id', protect, isAdmin, express.json(), station.updateFare);

// ----- Customer bookings -----
app.get('/book', protect, booking.showForm);
app.post('/book', protect, express.urlencoded(), booking.create);
app.get('/my-bookings', protect, booking.myBookings);
app.post('/my-bookings/:code/cancel', protect, booking.cancel);
app.patch('/api/profile', protect, express.json(), auth.updateProfile);

// ----- Admin bookings and report -----
app.get('/admin/bookings', protect, isAdmin, booking.allBookings);
app.get('/admin/report', protect, isAdmin, booking.downloadReport);
app.patch('/api/admin/bookings/:code/status', protect, isAdmin, express.json(), booking.updateStatus);

// ----- Tickets API -----
app.get('/api/tickets/:code', protect, booking.getTicket);

app.patch('/api/admin/stations/:id', protect, isAdmin, express.json(), station.updateStation);

app.get('/ticket/:code', protect, booking.showTicket);

app.post('/ticket/:code/pay', protect, booking.payTicket);
app.get('/admin/scan', protect, isAdmin, booking.showScan);
app.post('/api/admin/scan', protect, isAdmin, express.json(), booking.scanTicket);

app.get('/route', protect, route.showPlanner);
app.post('/route', protect, express.urlencoded(), route.plan);

// ----- Fallbacks (must stay last) -----
app.use((req, res) => res.status(404).send('Page not found'));

app.use((err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.url}`, err);
  res.status(500).send('Something went wrong');
});

module.exports = app;