const TICKET_HOURS = 2; // sample rule: valid for 2 hours from departure
const IST_OFFSET = '+05:30'; // India has no daylight saving, so this never changes

// Combine "2026-12-30" and "14:00" into the start and end of validity
function buildValidity(journeyDate, journeyTime) {
  const validFrom = new Date(`${journeyDate}T${journeyTime}:00${IST_OFFSET}`);
  const validUntil = new Date(validFrom.getTime() + TICKET_HOURS * 60 * 60 * 1000);
  return { validFrom, validUntil };
}

// Show a date as "2026-12-30 14:00" in IST
function formatIST(date) {
  if (!date) return 'Not recorded';
  const text = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(new Date(date));
  return text.replace(',', '');
}

module.exports = { buildValidity, formatIST, TICKET_HOURS };