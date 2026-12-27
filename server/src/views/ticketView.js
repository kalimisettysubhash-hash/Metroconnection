const escape = require('../utils/escape');
const { formatIST } = require('../utils/datetime');
const { page } = require('./theme');
function ticketState(b) {
  if (b.status === 'CANCELLED') return { text: 'CANCELLED', style: 'bad' };
  if (b.status === 'USED') return { text: 'USED', style: 'warn' };
  if (b.paymentStatus !== 'PAID') return { text: 'PAYMENT PENDING', style: 'warn' };
  if (!b.validFrom) return { text: 'PAID', style: 'ok' };
  const now = Date.now();
  if (now < new Date(b.validFrom)) return { text: 'NOT YET VALID', style: 'warn' };
  if (now > new Date(b.validUntil)) return { text: 'EXPIRED', style: 'bad' };
  return { text: 'VALID NOW', style: 'ok' };
}
const row = (label, value) => `<div class="row"><span class="muted">${label}</span><span style="text-align:right">${escape(value)}</span></div>`;
module.exports = (b, qrImage) => {
 const state = ticketState(b), paid = b.paymentStatus === 'PAID', code = escape(b.bookingCode);
 const pay = b.status === 'CONFIRMED' && !paid ? `<form method="POST" action="/ticket/${code}/pay" style="padding:0 26px 22px"><p class="small">Simulated payment. No real money is charged.</p><button type="submit">Pay ₹${escape(b.fare)} · simulated</button></form>` : '';
 const qr = paid ? `<div style="text-align:center;padding:20px;border-top:1px solid #ffffff12"><img class="qr" src="${escape(qrImage)}" alt="Ticket QR code for booking ${code}"><p class="small">Show this QR at the gate. It contains only the booking code.</p></div>` : '';
 const content = `<article class="card ticket-panel"><header class="ticket-head"><div><span class="eyebrow">METROCONNECT · DIGITAL TICKET</span><h2 style="margin:5px 0 0">Your city ride</h2></div><span class="badge ${state.style}">${state.text}</span></header><div class="ticket-body">${row('Booking code', b.bookingCode)}${row('Customer', b.customerName || 'Not recorded')}${row('Email', b.customerEmail || 'Not recorded')}${row('From', b.from)}${row('To', b.to)}${row('Journey date', b.date || 'Not recorded')}${row('Departure time', b.time || 'Not recorded')}${row('Passengers', b.passengers)}${row('Seat', b.seat || 'General boarding (no seat)')}${row('Booked at', formatIST(b.bookedAt))}${row('Valid from', formatIST(b.validFrom))}${row('Valid until', formatIST(b.validUntil))}${row('Payment', paid ? 'PAID · ' + formatIST(b.paidAt) : 'UNPAID')}${row('Fare', '₹' + b.fare)}</div><div class="ticket-tear"></div>${pay}${qr}<p class="small muted" style="text-align:center;padding:0 20px">All times are IST. Sample ticket for an academic project. Not valid for real travel.</p><div class="actions" style="justify-content:space-between;padding:0 24px 22px"><a href="/my-bookings">My bookings</a><a href="/dashboard">Dashboard</a></div></article>`;
 return page(content);
};
