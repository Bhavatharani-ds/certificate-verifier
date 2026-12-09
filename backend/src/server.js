const fs = require('fs');
const http = require('http');
const https = require('https');
const app = require('./app');
const config = require('./config/env');
const { checkSupabaseConnection } = require('./config/supabase');

async function startServer() {
  try {
    await checkSupabaseConnection();
    console.log('[SCVP] Connected to Supabase PostgreSQL.');

    await fs.promises.mkdir(config.storageDir, { recursive: true });

    let server;
    if (config.enableHttps && config.sslKeyPath && config.sslCertPath) {
      const credentials = {
        key: fs.readFileSync(config.sslKeyPath),
        cert: fs.readFileSync(config.sslCertPath),
      };
      server = https.createServer(credentials, app);
      console.log('[SCVP] HTTPS/TLS mode enabled.');
    } else {
      server = http.createServer(app);
    }

    server.listen(config.port, () => {
      console.log(`[SCVP] Backend API listening on port ${config.port} (${config.nodeEnv})`);
    });

    const shutdown = () => {
      console.log('\n[SCVP] Shutting down gracefully...');
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[SCVP] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
