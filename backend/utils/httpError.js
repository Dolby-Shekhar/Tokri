// Create an Error carrying an HTTP status so the central error handler can reply properly.
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

module.exports = httpError;
