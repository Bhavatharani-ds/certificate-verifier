const mongoose = require('mongoose');
const config = require('./env');

/**
 * Establishes MongoDB connection via Mongoose with strict query sanitization enabled.
 */
async function connectDB(uriOverride) {
  const uri = uriOverride || config.mongodbUri;
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('[SCVP DB] MongoDB connection error:', err.message);
  });

  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
