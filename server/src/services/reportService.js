const fs = require('fs/promises');
const { createWriteStream } = require('fs');
const path = require('path');
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');
const { formatIST } = require('../utils/datetime');

const HEADER = 'code,customer,from,to,journey_date,departure,passengers,fare,status,booked_at,valid_from,valid_until\n';

// Put a value in quotes so commas inside it don't break the CSV
const csvSafe = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

// Creates a NEW transform for each report.
// A stream can only be used once, so it must not be shared.
function createCsvRowTransform() {
  return new Transform({
    writableObjectMode: true,
    transform(b, encoding, callback) {
      const line = [
        b.bookingCode, b.customerName, b.from, b.to, b.date, b.time,
        b.passengers, b.fare, b.status,
        formatIST(b.bookedAt), formatIST(b.validFrom), formatIST(b.validUntil)
      ].map(csvSafe).join(',') + '\n';
      callback(null, line);
    }
  });
}

exports.writeBookingReport = async (bookings) => {
  const folder = path.join(__dirname, '..', '..', 'exports');
  await fs.mkdir(folder, { recursive: true });
  const filePath = path.join(folder, 'bookings.csv');

  const output = createWriteStream(filePath);
  output.write(HEADER);

  await pipeline(Readable.from(bookings), createCsvRowTransform(), output);
  return filePath;
};

// Test: runs only when you start this file directly
if (require.main === module) {
  exports.writeBookingReport([
    { bookingCode: 'T1', from: 'A', to: 'B', date: '2026-12-30', time: '14:00', passengers: 1, fare: 10, status: 'CONFIRMED', bookedAt: new Date(), validFrom: new Date(), validUntil: new Date() }
  ])
    .then((file) => console.log('Saved to:', file))
    .catch((error) => console.log('Error:', error.message));
}