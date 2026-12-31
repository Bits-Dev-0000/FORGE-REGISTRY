const path = require('node:path');
const os = require('node:os');

process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://forge:test@localhost:5432/forge_registry_test';
process.env.JWT_SECRET = 'unit-test-secret';
process.env.STORAGE_DIR = path.join(os.tmpdir(), 'forge-registry-unit-storage');

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  API_TOKEN_PREFIX,
  hashToken,
  generateApiToken,
  isApiToken,
  signSessionToken,
  verifySessionToken,
} = require('../src/services/token.service');

test('API tokens have the expected format and are stored as SHA-256 hashes', () => {
  const { token, tokenHash } = generateApiToken();
  assert.ok(token.startsWith(API_TOKEN_PREFIX));
  assert.equal(token.length, API_TOKEN_PREFIX.length + 64);
  assert.equal(tokenHash, hashToken(token));
  assert.match(tokenHash, /^[0-9a-f]{64}$/);
  assert.notEqual(tokenHash, token);
  assert.ok(isApiToken(token));
  assert.ok(!isApiToken('eyJhbGciOiJIUzI1NiJ9.e30.x'));
});

test('session tokens round-trip and reject tampering', () => {
  const token = signSessionToken({ id: 'user_123' });
  const payload = verifySessionToken(token);
  assert.equal(payload.sub, 'user_123');
  assert.equal(payload.type, 'session');
  assert.throws(() => verifySessionToken(`${token}x`));
  const tampered = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
  assert.throws(() => verifySessionToken(tampered));
  const [header, body, signature] = token.split('.');
  const forgedBody = Buffer.from(JSON.stringify({ sub: 'user_999', type: 'session' })).toString('base64url');
  assert.throws(() => verifySessionToken(`${header}.${forgedBody}.${signature}`));
});
