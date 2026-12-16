const mongoose = require('mongoose');

const connectDB = async () => {
  let uri = process.env.MONGO_URI;

  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGO_URI is not set');
    }
    // 127.0.0.1 (not "localhost") avoids the IPv6 ::1 ECONNREFUSED problem on Node 17+.
    uri = 'mongodb://127.0.0.1:27017/ecommerce';
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB Connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
