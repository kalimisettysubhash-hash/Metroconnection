const Station = require('../models/stationModel');
const { findRoute } = require('../utils/routePlanner');
const routeView = require('../views/routeView');

exports.showPlanner = (req, res) => {
  res.send(routeView(Station.getAll(), null));
};

exports.plan = (req, res) => {
  const stations = Station.getAll();
  const from = stations.find(s => s.station_id === Number(req.body.from));
  const to = stations.find(s => s.station_id === Number(req.body.to));

  if (!from || !to || from.station_id === to.station_id) {
    return res.status(400).send(routeView(stations, null, 'Choose two different stations'));
  }

  const codes = findRoute(stations, from.station_code, to.station_code);
  if (!codes) {
    return res.send(routeView(stations, null, 'No route found. The stations are not connected yet.'));
  }

  const byCode = Object.fromEntries(stations.map(s => [s.station_code, s]));
  const route = codes.map(code => byCode[code]);
  res.send(routeView(stations, { route, stops: route.length - 1 }));
};