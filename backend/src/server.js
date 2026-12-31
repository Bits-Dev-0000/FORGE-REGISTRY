const { app } = require('./app');
const { env } = require('./config/environment');
const { prisma } = require('./config/database');
const { ensureStorage } = require('./services/storage.service');

ensureStorage();

const server = app.listen(env.port, () => {
  console.log(`Forge Registry API listening on port ${env.port} (${env.nodeEnv})`);
});

let shuttingDown = false;

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, shutting down`);

  server.close(() => {
    prisma
      .$disconnect()
      .catch(() => {})
      .finally(() => process.exit(0));
  });

  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
