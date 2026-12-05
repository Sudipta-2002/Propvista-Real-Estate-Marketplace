const dns = require('dns');
const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the MONGODB_URI environment variable.
 * @returns {Promise<mongoose.Connection>}
 */
const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  // On Windows networks where Node c-ares defaults to 127.0.0.1, mongodb+srv SRV lookups can fail
  const currentDns = dns.getServers();
  if (
    currentDns.length === 0 ||
    currentDns.every((ip) => ip === '127.0.0.1' || ip === '::1')
  ) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  const conn = await mongoose.connect(process.env.MONGODB_URI, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
  });
  console.log(`MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
  return conn.connection;
};

module.exports = connectDB;
