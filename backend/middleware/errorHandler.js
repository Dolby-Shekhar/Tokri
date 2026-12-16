const notFound = (req, res, next) => {
  const err = new Error(`Not found - ${req.originalUrl}`);
  err.status = 404;
  next(err);
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const isProd = process.env.NODE_ENV === 'production';
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID or value';
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.code === 11000) {
    status = 409;
    message = 'A record with this value already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  }

  if (status >= 500) {
    console.error(err);
    // Never leak internals (stack traces, driver errors) to clients in production.
    if (isProd) message = 'Internal server error';
  }

  res.status(status).json({
    message,
    ...(!isProd && status >= 500 ? { stack: err.stack } : {}),
  });
};

module.exports = errorHandler;
module.exports.notFound = notFound;
