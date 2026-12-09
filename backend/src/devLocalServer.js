const fs = require('fs');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./app');
const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./seed/seedData');

async function startLocalDev() {
  try {
    await fs.promises.mkdir(config.storageDir, { recursive: true });

    const mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await connectDB(uri);
    console.log('[SCVP] Connected to local in-memory MongoDB.');

    await seedDatabase({ clearExisting: true });
    console.log('[SCVP] Demo database seeded (all 5 roles + sample certificates).');

    const server = app.listen(config.port, () => {
      console.log(`[SCVP] Backend API running at http://localhost:${config.port}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await disconnectDB();
        await mongod.stop();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[SCVP] Failed to start local dev server:', err);
    process.exit(1);
  }
}

startLocalDev();
