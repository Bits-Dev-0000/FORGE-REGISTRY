const { prisma } = require('../config/database');
const { HttpError } = require('../utils/errors');
const { hashToken, isApiToken, verifySessionToken } = require('../services/token.service');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, value] = header.split(' ');
    if (scheme !== 'Bearer' || !value) throw new HttpError(401, 'Authentication required');

    let user;
    if (isApiToken(value)) {
      const record = await prisma.apiToken.findUnique({
        where: { tokenHash: hashToken(value) },
        include: { user: true },
      });
      if (!record || record.revokedAt) throw new HttpError(401, 'Invalid or revoked API token');
      user = record.user;
      req.apiTokenId = record.id;
      prisma.apiToken
        .update({ where: { id: record.id }, data: { lastUsedAt: new Date() } })
        .catch(() => {});
    } else {
      let payload;
      try {
        payload = verifySessionToken(value);
      } catch {
        throw new HttpError(401, 'Invalid or expired session');
      }
      user = await prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user) throw new HttpError(401, 'Invalid or expired session');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { authenticate };
