const path = require('node:path');

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const storageDir = path.resolve(
  process.env.STORAGE_DIR || path.join(__dirname, '..', '..', 'storage', 'packages'),
);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  storageDir,
  uploadTmpDir: path.join(path.dirname(storageDir), 'tmp'),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_SIZE_MB || 10) * 1024 * 1024,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  registryUrl: process.env.REGISTRY_URL || 'http://localhost',
};

module.exports = { env };
