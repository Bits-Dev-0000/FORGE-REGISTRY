const fs = require('node:fs');
const path = require('node:path');
const { env } = require('../config/environment');

function ensureStorage() {
  fs.mkdirSync(env.storageDir, { recursive: true });
  fs.mkdirSync(env.uploadTmpDir, { recursive: true });
}

function archiveRelativePath(name, version) {
  return path.posix.join(name, `${version}.tar.gz`);
}

function resolveArchivePath(archivePath) {
  const resolved = path.resolve(env.storageDir, archivePath);
  if (!resolved.startsWith(env.storageDir + path.sep)) {
    throw new Error('Archive path escapes the storage directory');
  }
  return resolved;
}

/**
 * Copy a validated temp upload into immutable storage and return its relative path.
 * Uses COPYFILE_EXCL so an existing published archive can never be overwritten.
 */
async function saveArchive(tempPath, name, version) {
  const relative = archiveRelativePath(name, version);
  const destination = resolveArchivePath(relative);
  await fs.promises.mkdir(path.dirname(destination), { recursive: true });
  try {
    await fs.promises.copyFile(tempPath, destination, fs.constants.COPYFILE_EXCL);
  } catch (err) {
    if (err.code !== 'EEXIST') {
      await fs.promises.unlink(destination).catch(() => {});
    }
    throw err;
  }
  await fs.promises.unlink(tempPath).catch(() => {});
  return relative;
}

async function removeArchive(relativePath) {
  if (!relativePath) return;
  await fs.promises.unlink(resolveArchivePath(relativePath)).catch(() => {});
}

module.exports = {
  ensureStorage,
  archiveRelativePath,
  resolveArchivePath,
  saveArchive,
  removeArchive,
};
