const bcrypt = require('bcryptjs')
const User = require('../models/Users')
const jwt = require('jsonwebtoken')



//register
exports.register = async (req, res) => {
  const { name, email, password } = req.body;

  // 1. Check the input FIRST
  if (!name || !email || !password || password.length < 6) {
    return res.status(400).send('Fill all fields. Password needs 6 or more characters.');
  }

  // 2. Check for the same email
  const oldUser = await User.findOne({ email: String(email) });
  if (oldUser) {
    return res.status(409).send('Email already registered');
  }

  // 3. Hash the password
  const hashedPassword = await bcrypt.hash(password, 10);

  // 4. Save the user
  await User.create({ name: name, email: email, password: hashedPassword });

  res.send('Registration successful. <a href="/login">Login</a>');
};

//login with jwt token creation
exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email) });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).send('Wrong email or password');
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
     process.env.JWT_SECRET, 
     { expiresIn: '1h' });
  res.cookie('token', token, { httpOnly: true, sameSite: 'strict' });
  res.redirect('/dashboard');
};

const crypto = require('crypto');

// Step 1: create a reset link and print it in the terminal
exports.forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email) });

  // Same reply whether or not the email exists, so nobody can guess emails
  if (user) {
    user.resetToken = crypto.randomBytes(20).toString('hex');
    user.resetExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save();
    console.log(`Reset link: http://localhost:3000/reset/${user.resetToken}`);
  }

  res.send('If this email is registered, a reset link has been created. Check the terminal.');
};

// Step 2: set the new password
exports.resetPassword = async (req, res) => {
  const user = await User.findOne({
    resetToken: req.params.token,
    resetExpires: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(400).send('Link is invalid or expired.');
  }

  user.password = await bcrypt.hash(req.body.password, 10);
  user.resetToken = undefined;
  user.resetExpires = undefined;
  await user.save();

  res.send('Password changed. <a href="/login">Login</a>');
};

exports.updateProfile = async (req, res) => {
  const name = String(req.body.name || '').trim();

  if (!name) {
    return res.status(400).json({ message: 'Name is required' });
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { name },
    { new: true }
  );

  res.json({ message: 'Profile updated', name: user.name, email: user.email });
};