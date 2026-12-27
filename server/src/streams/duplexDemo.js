const { Duplex } = require('stream');

const duplex = new Duplex({
  // Reading side: data is pushed into it by write() below
  read() {},

  // Writing side: receives data and sends a reply to the reading side
  write(chunk, encoding, callback) {
    this.push(`Echo: ${chunk}`);
    callback(); // tells Node this chunk is done
  }
});

// Listen on the reading side
duplex.on('data', (data) => console.log(data.toString()));

// Send data into the writing side
duplex.write('hello');
duplex.write('world');