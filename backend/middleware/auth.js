const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const getToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
};

// Returns the user for a valid token, otherwise null.
const resolveUser = async (token) => {
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    return null;
  }

  const user = await User.findById(decoded.id);
  if (!user) return null;

  // Tokens issued before the last password change are no longer valid.
  if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    return null;
  }
  return user;
};

const protect = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (!token) return res.status(401).json({ message: 'Not authorized, no token' });

  const user = await resolveUser(token);
  if (!user) return res.status(401).json({ message: 'Not authorized, token failed' });

  req.user = user;
  return next();
});

// Attaches req.user when a valid token is present but never rejects the request.
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (token) {
    const user = await resolveUser(token);
    if (user) req.user = user;
  }
  next();
});

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ message: 'Not authorized as admin' });
};

module.exports = { protect, optionalAuth, adminOnly };
