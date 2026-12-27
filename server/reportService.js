const fs = require('fs/promises');
const { createWriteStream } = require('fs');
const path = require('path');
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');

const HEADER = 'code,from,to,date,passengers,fare,status\n';

// Transform: turns one booking object into one CSV line
const toCsvRow = new Transform({
  writableObjectMode: true,
  transform(b, encoding, callback) {
    const line = [b.bookingCode, b.from, b.to, b.date, b.passengers, b.fare, b.status].join(',') + '\n';
    callback(null, line);
  }
});

exports.writeBookingReport = async (bookings) => {
  const folder = path.join(__dirname, '..', '..', 'exports');
  await fs.mkdir(folder, { recursive: true });
  const filePath = path.join(folder, 'bookings.csv');

  const output = createWriteStream(filePath);
  output.write(HEADER);

  // Readable → Transform → Writable, with error handling and cleanup
  await pipeline(Readable.from(bookings), toCsvRow, output);
  return filePath;
};

// Test: runs only when you start this file directly
if (require.main === module) {
  exports.writeBookingReport([
    { bookingCode: 'T1', from: 'A', to: 'B', date: '2026-12-30', passengers: 1, fare: 10, status: 'CONFIRMED' }
  ])
    .then((file) => console.log('Saved to:', file))
    .catch((error) => console.log('Error:', error.message));
}