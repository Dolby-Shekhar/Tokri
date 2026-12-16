// Express 4 does not catch rejected promises from async handlers. This forwards them to next(err).
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
