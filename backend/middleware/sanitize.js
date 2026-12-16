// Strips MongoDB operator keys ("$gt", "$ne", ...) and dotted keys from user input to stop
// NoSQL operator injection, e.g. {"email": {"$gt": ""}} on the login route.
const clean = (value) => {
  if (Array.isArray(value)) {
    value.forEach(clean);
  } else if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        clean(value[key]);
      }
    }
  }
};

module.exports = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
