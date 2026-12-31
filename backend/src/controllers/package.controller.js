const crypto = require('node:crypto');
const fs = require('node:fs');
const { Prisma } = require('@prisma/client');
const { prisma } = require('../config/database');
const { HttpError } = require('../utils/errors');
const { listQuerySchema } = require('../utils/validation');
const { readArchive } = require('../services/manifest.service');
const {
  ensureStorage,
  resolveArchivePath,
  saveArchive,
  removeArchive,
} = require('../services/storage.service');
const {
  packageListInclude,
  shapePackageListItem,
  shapeVersion,
  shapePackageDetail,
} = require('../services/package.service');

async function listPackages(req, res) {
  const { q, page, limit } = listQuerySchema.parse(req.query);
  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      }
    : {};

  const [total, packages] = await prisma.$transaction([
    prisma.package.count({ where }),
    prisma.package.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: packageListInclude,
    }),
  ]);

  res.json({
    packages: packages.map(shapePackageListItem),
    total,
    page,
    limit,
  });
}

async function getPackage(req, res) {
  const pkg = await prisma.package.findUnique({
    where: { name: req.params.name },
    include: {
      owners: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { username: true, displayName: true } } },
      },
      versions: {
        orderBy: { publishedAt: 'desc' },
        include: { dependencies: { orderBy: { name: 'asc' } } },
      },
    },
  });
  if (!pkg) throw new HttpError(404, `Package "${req.params.name}" not found`);
  res.json({ package: shapePackageDetail(pkg) });
}

async function getVersion(req, res) {
  const pkg = await prisma.package.findUnique({
    where: { name: req.params.name },
    select: {
      name: true,
      versions: {
        where: { version: req.params.version },
        take: 1,
        include: { dependencies: { orderBy: { name: 'asc' } } },
      },
    },
  });
  const version = pkg?.versions[0];
  if (!version) {
    throw new HttpError(404, `Version ${req.params.version} of "${req.params.name}" not found`);
  }
  res.json({
    package: pkg.name,
    version: { ...shapeVersion(version), readme: version.readme || null },
  });
}

async function publishPackage(req, res) {
  if (!req.file) {
    throw new HttpError(400, 'Archive file is required (multipart field "archive")');
  }

  ensureStorage();
  const file = req.file;
  let savedRelativePath = null;

  try {
    const { manifest, readme } = await readArchive(file.path);

    const existingPackage = await prisma.package.findUnique({ where: { name: manifest.name } });
    if (existingPackage) {
      const ownership = await prisma.packageOwner.findUnique({
        where: {
          packageId_userId: { packageId: existingPackage.id, userId: req.user.id },
        },
      });
      if (!ownership) throw new HttpError(403, `You do not own package "${manifest.name}"`);

      const existingVersion = await prisma.packageVersion.findUnique({
        where: {
          packageId_version: { packageId: existingPackage.id, version: manifest.version },
        },
        select: { id: true },
      });
      if (existingVersion) {
        throw new HttpError(
          409,
          `Version ${manifest.version} of "${manifest.name}" is already published and cannot be overwritten`,
        );
      }
    }

    const bytes = await fs.promises.readFile(file.path);
    const checksum = `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
    try {
      savedRelativePath = await saveArchive(file.path, manifest.name, manifest.version);
    } catch (err) {
      if (err.code === 'EEXIST') {
        throw new HttpError(
          409,
          `Version ${manifest.version} of "${manifest.name}" is already published and cannot be overwritten`,
        );
      }
      throw err;
    }

    try {
      const createdVersion = await prisma.$transaction(async (tx) => {
        let packageId;
        const metadata = {
          description: manifest.description,
          repository: manifest.repository,
          license: manifest.license,
          homepage: manifest.homepage,
        };

        if (existingPackage) {
          packageId = existingPackage.id;
          await tx.package.update({ where: { id: packageId }, data: metadata });
        } else {
          const created = await tx.package.create({
            data: {
              name: manifest.name,
              ...metadata,
              owners: { create: { userId: req.user.id } },
            },
          });
          packageId = created.id;
        }

        return tx.packageVersion.create({
          data: {
            packageId,
            version: manifest.version,
            checksum,
            size: bytes.length,
            archivePath: savedRelativePath,
            edition: manifest.edition,
            readme,
            ...metadata,
            publishedById: req.user.id,
            dependencies: {
              create: Object.entries(manifest.dependencies).map(([name, requirement]) => ({
                name,
                requirement,
              })),
            },
          },
          include: { dependencies: true },
        });
      });

      res.status(201).json({ package: manifest.name, version: shapeVersion(createdVersion) });
    } catch (err) {
      await removeArchive(savedRelativePath);
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new HttpError(
          409,
          `Version ${manifest.version} of "${manifest.name}" is already published and cannot be overwritten`,
        );
      }
      throw err;
    }
  } finally {
    await fs.promises.unlink(file.path).catch(() => {});
  }
}

async function downloadVersion(req, res, next) {
  const pkg = await prisma.package.findUnique({
    where: { name: req.params.name },
    select: {
      name: true,
      versions: {
        where: { version: req.params.version },
        take: 1,
        select: { id: true, version: true, archivePath: true, checksum: true },
      },
    },
  });
  const version = pkg?.versions[0];
  if (!version) {
    throw new HttpError(404, `Version ${req.params.version} of "${req.params.name}" not found`);
  }

  let filePath;
  let stat;
  try {
    filePath = resolveArchivePath(version.archivePath);
    stat = await fs.promises.stat(filePath);
  } catch {
    throw new HttpError(404, 'Package archive is missing from storage');
  }

  await prisma.$transaction([
    prisma.packageVersion.update({
      where: { id: version.id },
      data: { downloads: { increment: 1 } },
    }),
    prisma.download.create({ data: { versionId: version.id } }),
  ]);

  res.setHeader('Content-Type', 'application/gzip');
  res.setHeader('Content-Length', stat.size);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${pkg.name}-${version.version}.tar.gz"`,
  );
  res.setHeader('X-Checksum-Sha256', version.checksum.replace(/^sha256:/, ''));

  const stream = fs.createReadStream(filePath);
  stream.on('error', (err) => {
    if (!res.headersSent) next(err);
    else res.destroy(err);
  });
  stream.pipe(res);
}

async function yankVersion(req, res) {
  const pkg = await prisma.package.findUnique({
    where: { name: req.params.name },
    include: { owners: { where: { userId: req.user.id }, select: { userId: true } } },
  });
  if (!pkg) throw new HttpError(404, `Package "${req.params.name}" not found`);
  if (pkg.owners.length === 0) {
    throw new HttpError(403, 'Only package owners can yank versions');
  }

  const version = await prisma.packageVersion.findUnique({
    where: { packageId_version: { packageId: pkg.id, version: req.params.version } },
    include: { dependencies: true },
  });
  if (!version) {
    throw new HttpError(404, `Version ${req.params.version} of "${req.params.name}" not found`);
  }

  const updated = version.yanked
    ? version
    : await prisma.packageVersion.update({
        where: { id: version.id },
        data: { yanked: true },
        include: { dependencies: true },
      });

  res.json({ package: pkg.name, version: shapeVersion(updated) });
}

module.exports = {
  listPackages,
  getPackage,
  getVersion,
  publishPackage,
  downloadVersion,
  yankVersion,
};
