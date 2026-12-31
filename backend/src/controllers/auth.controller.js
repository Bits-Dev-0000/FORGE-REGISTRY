const { Algorithm, hash, verify } = require('@node-rs/argon2');
const { prisma } = require('../config/database');
const { HttpError } = require('../utils/errors');
const { registerSchema, loginSchema, createTokenSchema } = require('../utils/validation');
const { toPublicUser } = require('../services/package.service');
const { generateApiToken, signSessionToken } = require('../services/token.service');

const ARGON_OPTIONS = {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

async function register(req, res) {
  const data = registerSchema.parse(req.body);

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username: data.username }, { email: data.email }] },
    select: { username: true, email: true },
  });
  if (existing) {
    const field = existing.username === data.username ? 'Username' : 'Email';
    throw new HttpError(409, `${field} is already registered`);
  }

  const passwordHash = await hash(data.password, ARGON_OPTIONS);
  let user;
  try {
    user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        displayName: data.displayName || null,
        passwordHash,
      },
    });
  } catch (err) {
    if (err && err.code === 'P2002') {
      const target = String(err.meta?.target || '');
      throw new HttpError(409, `${target.includes('email') ? 'Email' : 'Username'} is already registered`);
    }
    throw err;
  }

  res.status(201).json({ token: signSessionToken(user), user: toPublicUser(user) });
}

async function login(req, res) {
  const data = loginSchema.parse(req.body);
  const identifier = data.login.toLowerCase();

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
  });
  if (!user) throw new HttpError(401, 'Invalid email/username or password');

  let valid = false;
  try {
    valid = await verify(user.passwordHash, data.password, ARGON_OPTIONS);
  } catch {
    valid = false;
  }
  if (!valid) throw new HttpError(401, 'Invalid email/username or password');

  res.json({ token: signSessionToken(user), user: toPublicUser(user) });
}

async function me(req, res) {
  res.json({ user: toPublicUser(req.user) });
}

async function listTokens(req, res) {
  const tokens = await prisma.apiToken.findMany({
    where: { userId: req.user.id, revokedAt: null },
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, createdAt: true, lastUsedAt: true },
  });
  res.json({ tokens });
}

async function createToken(req, res) {
  const data = createTokenSchema.parse(req.body);
  const { token, tokenHash } = generateApiToken();

  const record = await prisma.apiToken.create({
    data: { name: data.name, tokenHash, userId: req.user.id },
    select: { id: true, name: true, createdAt: true, lastUsedAt: true },
  });

  // The plaintext token is only ever returned here.
  res.status(201).json({ token, apiToken: record });
}

async function revokeToken(req, res) {
  const result = await prisma.apiToken.updateMany({
    where: { id: req.params.id, userId: req.user.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (result.count === 0) throw new HttpError(404, 'Token not found');
  res.status(204).end();
}

module.exports = { register, login, me, listTokens, createToken, revokeToken };
