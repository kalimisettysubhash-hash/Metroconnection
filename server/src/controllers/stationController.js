const Station = require('../models/stationModel');
const adminView = require('../views/adminView');
const db = require('../database/db');
// Show the admin page with all stations
exports.showAdmin = (req, res) => res.send(adminView(Station.getAll()));

// Add a new station
exports.add = (req, res) => {
  const { code, name, zone } = req.body;
  const valid = /^[A-Za-z0-9 .\-]+$/;

  if (!valid.test(code) || !valid.test(name) || !['1', '2', '3'].includes(zone)) {
    return res.status(400).send('Use only letters, numbers and spaces, and zone 1 to 3');
  }

  Station.add(code, name, Number(zone));
  res.redirect('/admin');
};

// Delete a station
exports.remove = (req, res) => {
  Station.remove(req.params.id);
  res.redirect('/admin');
};

exports.updateFare = (req, res) => {
  const { baseFare } = req.body;
  const fare = Number(baseFare);

  if (!Number.isFinite(fare) || fare < 0) {
    return res.status(400).json({ message: 'Fare must be a number, 0 or more' });
  }

  const result = db.prepare(
    'UPDATE fare_rules SET base_fare = ? WHERE fare_rule_id = ?'
  ).run(fare, req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({ message: 'Fare rule not found' });
  }

  res.json({ message: 'Fare updated', fareRuleId: req.params.id, baseFare: fare });
};

exports.updateStation = (req, res) => {
  const name = String(req.body.name || '').trim();
  const valid = /^[A-Za-z0-9 .\-]+$/;

  if (!valid.test(name)) {
    return res.status(400).json({ message: 'Use only letters, numbers, spaces, dots and dashes' });
  }

  const result = db.prepare(
    'UPDATE stations SET station_name = ? WHERE station_id = ?'
  ).run(name, req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({ message: 'Station not found' });
  }

  res.json({ message: 'Station renamed', stationId: req.params.id, name });
};