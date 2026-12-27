const fs = require('fs');
const fsp = require('fs/promises');

// 1. Buffer: text → bytes → text
const bytes = Buffer.from('MetroConnect');
console.log('Bytes:', bytes);
console.log('Text back:', bytes.toString());

// 2. Sync: the program waits here until the file is written
console.time('sync');
fs.writeFileSync('exports/sync-test.txt', 'sync data');
console.timeEnd('sync');

// 3. Async: the program keeps going while the file is written
console.time('async');
fsp.writeFile('exports/async-test.txt', 'async data').then(() => {
  console.timeEnd('async');
  console.log('Async file saved');
});

console.log('This line runs before the async write finishes');