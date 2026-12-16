const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { generateToken } = require('../utils/helpers');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

// bcrypt hash of a random string, compared against when the email is unknown so response
// timing does not reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  address: user.address,
  token: generateToken(user._id),
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const userExists = await User.findOne({ email });
  if (userExists) throw httpError(400, 'User already exists');

  // SECURITY: role is never read from the request. Admins are created only by the seeder / DB.
  const user = await User.create({ name, email, password, role: 'user' });
  res.status(201).json(userResponse(user));
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw httpError(401, 'Invalid email or password');
  }
  if (!(await user.comparePassword(password))) throw httpError(401, 'Invalid email or password');

  res.json(userResponse(user));
});

const getProfile = asyncHandler(async (req, res) => {
  res.json(req.user);
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw httpError(404, 'User not found');

  const { name, email, phone, address, password, currentPassword } = req.body;

  // Changing the email or password requires the current password, so a stolen session token
  // alone cannot take over the account.
  const emailChanged = Boolean(email) && email !== user.email;
  if ((emailChanged || password) && !(currentPassword && (await user.comparePassword(currentPassword)))) {
    throw httpError(400, 'Current password is incorrect');
  }

  if (emailChanged) {
    const taken = await User.findOne({ email, _id: { $ne: user._id } });
    if (taken) throw httpError(400, 'Email is already in use');
    user.email = email;
  }
  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address) {
    user.address = {
      street: address.street,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      country: address.country || 'India',
    };
  }

  if (password) {
    user.password = password;
  }

  const updated = await user.save();
  res.json(userResponse(updated));
});

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');

// Sends through Resend (https://resend.com). Without a key, the link is only printed in development.
const sendResetEmail = async (to, link) => {
  if (!process.env.RESEND_API_KEY) {
    if (process.env.NODE_ENV !== 'production') console.log(`Password reset link: ${link}`);
    else console.warn('RESEND_API_KEY is not set, so no reset email was sent');
    return;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject: 'Reset your Tokri password', text: `Reset your password (valid for 30 minutes): ${link}` }),
  });
  if (!r.ok) console.error('Reset email failed with status', r.status);
};

const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await User.updateOne({ _id: user._id }, { resetTokenHash: sha256(token), resetTokenExpires: Date.now() + 30 * 60 * 1000 });
    // Built from configuration, never from request headers. The token sits after # so it is not logged.
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    sendResetEmail(user.email, `${base}/reset-password#${token}`).catch((e) => console.error(e.message));
  }
  // Same answer either way, so this cannot be used to discover accounts.
  res.json({ message: 'If that email is registered, a reset link is on its way.' });
});

const resetPassword = asyncHandler(async (req, res) => {
  // Claiming the token in one step makes the link single-use.
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha256(req.body.token), resetTokenExpires: { $gt: new Date() } },
    { $unset: { resetTokenHash: 1, resetTokenExpires: 1 } },
    { returnDocument: 'after' }
  ).select('+password');
  if (!user) throw httpError(400, 'This reset link is invalid or has expired');
  user.password = req.body.password;
  await user.save();
  res.json({ message: 'Password updated. You can sign in now.' });
});

module.exports = { forgotPassword, resetPassword, register, login, getProfile, updateProfile };
