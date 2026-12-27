const mongoose = require('mongoose');

const User = mongoose.model('User', {
  name: String,
  email: String,
  password: String,
  role: { type: String, default: 'customer' },
  resetToken: String,
  resetExpires: Date
});


module.exports = User