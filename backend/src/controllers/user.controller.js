const { prisma } = require('../config/database');
const { HttpError } = require('../utils/errors');
const { packageListInclude, shapePackageListItem } = require('../services/package.service');

async function findUser(username) {
  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: { id: true, username: true, displayName: true, createdAt: true },
  });
  if (!user) throw new HttpError(404, `User "${username}" not found`);
  return user;
}

async function listUserPackages(userId) {
  const packages = await prisma.package.findMany({
    where: { owners: { some: { userId } } },
    orderBy: { updatedAt: 'desc' },
    include: packageListInclude,
  });
  return packages.map(shapePackageListItem);
}

async function getUser(req, res) {
  const user = await findUser(req.params.username);
  const packages = await listUserPackages(user.id);
  res.json({
    user: {
      username: user.username,
      displayName: user.displayName || null,
      createdAt: user.createdAt,
    },
    packages,
  });
}

async function getUserPackages(req, res) {
  const user = await findUser(req.params.username);
  res.json({ packages: await listUserPackages(user.id) });
}

module.exports = { getUser, getUserPackages };
