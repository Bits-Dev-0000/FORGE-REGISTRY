const crypto = require('node:crypto');
const fs = require('node:fs');
const multer = require('multer');
const { env } = require('../config/environment');
const { HttpError } = require('../utils/errors');

fs.mkdirSync(env.uploadTmpDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, env.uploadTmpDir),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.upload`),
  }),
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (req, file, cb) => {
    const ok =
      /\.(tar\.gz|tgz)$/i.test(file.originalname) ||
      ['application/gzip', 'application/x-gzip', 'application/x-tar'].includes(file.mimetype);
    cb(ok ? null : new HttpError(400, 'Archive must be a .tar.gz file'), ok);
  },
});

const uploadArchive = upload.single('archive');

module.exports = { uploadArchive };
