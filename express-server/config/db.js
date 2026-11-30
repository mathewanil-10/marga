const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'marga_db';

  if (!uri) {
    console.error('[MongoDB Error] MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      dbName: dbName,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000,
    });

    const maskedHost = conn.connection.host || 'MongoDB Atlas';
    console.log(`[MongoDB Connected] Host: ${maskedHost} | Database: ${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[MongoDB Connection Error] ${error.message}`);
    // Don't exit process in development to allow server to still provide diagnostic responses
    return null;
  }
};

module.exports = connectDB;
