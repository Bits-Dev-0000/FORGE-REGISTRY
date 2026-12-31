import crypto from 'node:crypto';

export const API_TOKEN_PREFIX = 'frg_';

export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateApiToken() {
  const token = `${API_TOKEN_PREFIX}${crypto.randomBytes(32).toString('hex')}`;
  return { token, tokenHash: hashToken(token) };
}

export function isApiToken(value: string) {
  return value.startsWith(API_TOKEN_PREFIX);
}
