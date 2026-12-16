const path = require('path');
const dotenv = require('dotenv');

// Load backend/.env first, then the repo-root .env (values already set are not overridden).
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const sanitize = require('./middleware/sanitize');

const isProd = process.env.NODE_ENV === 'production';

// Refuse to start with a missing/weak signing secret: anyone who knows it can forge admin tokens.
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  console.error(
    'FATAL: JWT_SECRET must be set to a random string of at least 32 characters.\n' +
      "Generate one with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""
  );
  process.exit(1);
}

// Load models so mongoose registers them
require('./models/User');
require('./models/Category');
require('./models/Product');
require('./models/Cart');
require('./models/Order');
require('./models/Review');
require('./models/Wishlist');

const app = express();

// Render (and most hosts) sit behind one reverse proxy; needed for correct client IPs in rate limiting.
if (isProd) app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'data:', 'https://cdnjs.cloudflare.com', 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:', 'https:'],
        'connect-src': ["'self'"],
        // Only upgrade to https in production, otherwise a local production build breaks on http://localhost.
        'upgrade-insecure-requests': isProd ? [] : null,
      },
    },
  })
);

// Allowed browser origins (comma-separated). Same-origin requests (the production setup) don't need CORS.
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    optionsSuccessStatus: 200,
  })
);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(sanitize);

// General API rate limit (auth routes have their own, stricter limits).
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests. Please slow down.' },
  })
);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/wishlist', require('./routes/wishlist'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date().toISOString() });
});

// Unknown /api routes must return a JSON 404, not the React index.html.
app.use('/api', errorHandler.notFound);

// Serve the React build in production
if (isProd) {
  const buildDir = path.join(__dirname, '../frontend/build');
  app.use(express.static(buildDir));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(buildDir, 'index.html'));
  });
}

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => console.log(`Server running on port ${PORT} (${isProd ? 'production' : 'development'})`));
  } catch (error) {
    console.error(`Failed to start: ${error.message}`);
    process.exit(1);
  }
};

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

start();
