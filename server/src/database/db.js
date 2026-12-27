
const { DatabaseSync } = require('node:sqlite');


const db = new DatabaseSync('metro.db');

const station = require('./stationList');

db.exec(`
  CREATE TABLE IF NOT EXISTS stations (
    station_id INTEGER PRIMARY KEY,
    station_code TEXT UNIQUE NOT NULL,
    station_name TEXT NOT NULL,
    zone INTEGER NOT NULL
  )
`);

const insert = db.prepare(
  'INSERT OR IGNORE INTO stations (station_code, station_name, zone) VALUES (?, ?, ?)'
);
for (const [ stationCode, stationName, zone ] of station) {
  insert.run(stationCode, stationName, zone);
}

// 5. Read and show them
const stations = db.prepare('SELECT * FROM stations').all();

const One = db.prepare('SELECT*FROM stations WHERE station_code = ?').get('SC');

const zone1 = db.prepare('SELECT * FROM stations WHERE zone = ?').all(2);

db.prepare('UPDATE stations SET station_name = ? WHERE station_code = ?')
.run('Eden Gardens', 'BP');

// 6. Share the database with other files
db.exec(`
  CREATE TABLE IF NOT EXISTS fare_rules (
    fare_rule_id INTEGER PRIMARY KEY,
    from_zone INTEGER NOT NULL,
    to_zone INTEGER NOT NULL,
    base_fare REAL NOT NULL,
    UNIQUE (from_zone, to_zone)
  )
`);

const addFare = db.prepare(
  'INSERT OR IGNORE INTO fare_rules (from_zone, to_zone, base_fare) VALUES (?, ?, ?)'
);
addFare.run(1, 1, 10);
addFare.run(1, 2, 20);
addFare.run(2, 2, 10);
addFare.run(2, 2, 10);
addFare.run(2, 3, 20);
addFare.run(3, 3, 10);
addFare.run(1, 3, 30);
module.exports = db;