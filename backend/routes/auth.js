const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { body } = require('express-validator');
const router = express.Router();
const { register, login, getProfile, updateProfile, forgotPassword, resetPassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

// Brute-force protection: 10 failed logins / 15 min / IP (successful logins are not counted).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});

// Stops mass account creation: 20 registrations / hour / IP.
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many accounts created from this IP. Please try again later.' },
});

const email = body('email').isString().trim().toLowerCase().isEmail().withMessage('A valid email is required').isLength({ max: 254 });
const newPassword = (chain) =>
  chain.isString().withMessage('Password must be text')
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters long');

router.post(
  '/register',
  registerLimiter,
  [
    body('name').isString().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters long'),
    email,
    newPassword(body('password')),
  ],
  validate,
  register
);

router.post(
  '/login',
  loginLimiter,
  [email, body('password').isString().notEmpty().withMessage('Password is required').isLength({ max: 72 })],
  validate,
  login
);

router.post('/forgot-password', registerLimiter, email, validate, forgotPassword);
router.post('/reset-password', loginLimiter, body('token').isString().isLength({ min: 64, max: 64 }).withMessage('Invalid reset link'), newPassword(body('password')), validate, resetPassword);

router.get('/profile', protect, getProfile);

router.put(
  '/profile',
  protect,
  [
    body('name').optional().isString().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters long'),
    body('email').optional().isString().trim().toLowerCase().isEmail().withMessage('A valid email is required'),
    body('phone').optional({ values: 'falsy' }).isString().trim().matches(/^[0-9+\-\s()]{7,20}$/).withMessage('Enter a valid phone number'),
    body('address').optional().isObject().withMessage('Invalid address'),
    body('address.street').optional().isString().trim().isLength({ max: 200 }),
    body('address.city').optional().isString().trim().isLength({ max: 100 }),
    body('address.state').optional().isString().trim().isLength({ max: 100 }),
    body('address.zipCode').optional({ values: 'falsy' }).isString().trim().matches(/^[1-9][0-9]{5}$/).withMessage('PIN code must be 6 digits'),
    body('address.country').optional().isString().trim().isLength({ max: 100 }),
    body('password').optional({ values: 'falsy' }).isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters long'),
    body('currentPassword').optional().isString(),
  ],
  validate,
  updateProfile
);

module.exports = router;
