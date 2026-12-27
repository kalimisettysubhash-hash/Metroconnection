const db = require('../database/db');

// All stations
exports.getAll = () => db.prepare('SELECT * FROM stations').all();

// Add a station
exports.add = (code, name, zone) =>
  db.prepare('INSERT OR IGNORE INTO stations (station_code, station_name, zone) VALUES (?, ?, ?)')
    .run(code, name, zone);

// Delete a station
exports.remove = (id) =>
  db.prepare('DELETE FROM stations WHERE station_id = ?').run(id);

// Fare between two zones
exports.getFare = (a, b) =>
  db.prepare('SELECT * FROM fare_rules WHERE from_zone = ? AND to_zone = ?')
    .get(Math.min(a, b), Math.max(a, b));