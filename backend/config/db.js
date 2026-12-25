const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rahul_portfolio';
  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 6000,
  });

  console.log(`[mongodb] Connected to ${mongoose.connection.name} (${mongoose.connection.host})`);
  return mongoose.connection;
}

module.exports = connectDB;
