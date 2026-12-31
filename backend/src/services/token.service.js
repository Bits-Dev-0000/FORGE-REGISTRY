const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const { env } = require('../config/environment');

const API_TOKEN_PREFIX = 'frg_';

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateApiToken() {
  const token = `${API_TOKEN_PREFIX}${crypto.randomBytes(32).toString('hex')}`;
  return { token, tokenHash: hashToken(token) };
}

function isApiToken(value) {
  return typeof value === 'string' && value.startsWith(API_TOKEN_PREFIX);
}

function signSessionToken(user) {
  return jwt.sign({ sub: user.id, type: 'session' }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function verifySessionToken(token) {
  const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  if (!payload || payload.type !== 'session' || typeof payload.sub !== 'string') {
    throw new Error('Invalid session token');
  }
  return payload;
}

module.exports = {
  API_TOKEN_PREFIX,
  hashToken,
  generateApiToken,
  isApiToken,
  signSessionToken,
  verifySessionToken,
};
