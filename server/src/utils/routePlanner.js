const interchanges = require('../database/interchanges');

// Build the network: neighbouring stations on the same line, plus interchanges
function buildGraph(stations) {
  const graph = new Map();

  const connect = (a, b) => {
    if (!graph.has(a)) graph.set(a, new Set());
    if (!graph.has(b)) graph.set(b, new Set());
    graph.get(a).add(b);
    graph.get(b).add(a);
  };

  // Group codes by line letter: R, B or G
  const lines = {};
  for (const s of stations) {
    const line = s.station_code.charAt(0);
    (lines[line] = lines[line] || []).push(s.station_code);
  }
  for (const codes of Object.values(lines)) {
    for (let i = 0; i < codes.length - 1; i++) connect(codes[i], codes[i + 1]);
  }

  for (const [a, b] of interchanges) connect(a, b);
  return graph;
}

// Breadth-first search: returns the list of station codes, or null
function findRoute(stations, fromCode, toCode) {
  const graph = buildGraph(stations);
  if (!graph.has(fromCode) || !graph.has(toCode)) return null;

  const parent = new Map([[fromCode, null]]);
  const queue = [fromCode];

  while (queue.length) {
    const current = queue.shift();
    if (current === toCode) break;
    for (const next of graph.get(current)) {
      if (!parent.has(next)) {
        parent.set(next, current);
        queue.push(next);
      }
    }
  }

  if (!parent.has(toCode)) return null;

  // Walk back from the destination to build the path
  const path = [];
  for (let code = toCode; code !== null; code = parent.get(code)) {
    path.unshift(code);
  }
  return path;
}

module.exports = { findRoute };