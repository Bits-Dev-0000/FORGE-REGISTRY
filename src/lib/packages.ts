import type { Prisma } from '@/generated/prisma/client';
import { prisma } from './prisma';
import { HttpError } from './errors';

export interface PublicUser {
  id: string;
  username: string;
  displayName: string | null;
  createdAt: Date;
}

export interface PackageListItem {
  name: string;
  description: string;
  repository: string | null;
  license: string | null;
  homepage: string | null;
  latestVersion: string | null;
  publishedAt: Date;
  updatedAt: Date;
  downloads: number;
}

export interface VersionInfo {
  version: string;
  checksum: string;
  size: number;
  edition: string;
  yanked: boolean;
  downloads: number;
  publishedAt: Date;
  description: string;
  dependencies: Record<string, string>;
}

export interface PackageDetail {
  name: string;
  description: string;
  repository: string | null;
  license: string | null;
  homepage: string | null;
  createdAt: Date;
  updatedAt: Date;
  downloads: number;
  latestVersion: string | null;
  readme: string | null;
  owners: { username: string; displayName: string | null }[];
  versions: VersionInfo[];
}

const packageListInclude = {
  versions: {
    orderBy: { publishedAt: 'desc' as Prisma.SortOrder },
    select: { version: true, yanked: true, publishedAt: true, downloads: true },
  },
} satisfies Prisma.PackageInclude;

type PackageWithVersions = Prisma.PackageGetPayload<{ include: typeof packageListInclude }>;

type VersionWithDeps = Prisma.PackageVersionGetPayload<{ include: { dependencies: true } }>;

export function toPublicUser(user: { id: string; username: string; name: string; createdAt: Date }): PublicUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.name || null,
    createdAt: user.createdAt,
  };
}

function totalDownloads(versions: { downloads: number }[]) {
  return versions.reduce((sum, version) => sum + (version.downloads || 0), 0);
}

export function shapePackageListItem(pkg: PackageWithVersions): PackageListItem {
  const versions = pkg.versions || [];
  const latest = versions.find((version) => !version.yanked) || versions[0] || null;
  return {
    name: pkg.name,
    description: pkg.description,
    repository: pkg.repository,
    license: pkg.license,
    homepage: pkg.homepage,
    latestVersion: latest ? latest.version : null,
    publishedAt: latest ? latest.publishedAt : pkg.createdAt,
    updatedAt: pkg.updatedAt,
    downloads: totalDownloads(versions),
  };
}

export function shapeVersion(version: VersionWithDeps): VersionInfo {
  return {
    version: version.version,
    checksum: version.checksum,
    size: version.size,
    edition: version.edition,
    yanked: version.yanked,
    downloads: version.downloads || 0,
    publishedAt: version.publishedAt,
    description: version.description,
    dependencies: Object.fromEntries(
      (version.dependencies || []).map((dependency) => [dependency.name, dependency.requirement]),
    ),
  };
}

export async function listPackages(params: { q?: string; page: number; limit: number }) {
  const { q, page, limit } = params;
  const where: Prisma.PackageWhereInput = q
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

  return {
    packages: packages.map(shapePackageListItem),
    total,
    page,
    limit,
  };
}

export async function getPackageDetail(name: string): Promise<PackageDetail> {
  const pkg = await prisma.package.findUnique({
    where: { name },
    include: {
      owners: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { username: true, name: true } } },
      },
      versions: {
        orderBy: { publishedAt: 'desc' },
        include: { dependencies: { orderBy: { name: 'asc' } } },
      },
    },
  });
  if (!pkg) throw new HttpError(404, `Package "${name}" not found`);

  const versions = pkg.versions || [];
  const latest = versions.find((version) => !version.yanked) || versions[0] || null;
  return {
    name: pkg.name,
    description: pkg.description,
    repository: pkg.repository,
    license: pkg.license,
    homepage: pkg.homepage,
    createdAt: pkg.createdAt,
    updatedAt: pkg.updatedAt,
    downloads: totalDownloads(versions),
    latestVersion: latest ? latest.version : null,
    readme: latest ? latest.readme : null,
    owners: (pkg.owners || []).map((owner) => ({
      username: owner.user.username,
      displayName: owner.user.name || null,
    })),
    versions: versions.map(shapeVersion),
  };
}

export async function getVersionDetail(name: string, version: string) {
  const pkg = await prisma.package.findUnique({
    where: { name },
    select: {
      name: true,
      versions: {
        where: { version },
        take: 1,
        include: { dependencies: { orderBy: { name: 'asc' } } },
      },
    },
  });
  const found = pkg?.versions[0];
  if (!pkg || !found) {
    throw new HttpError(404, `Version ${version} of "${name}" not found`);
  }
  return {
    package: pkg.name,
    version: { ...shapeVersion(found), readme: found.readme || null },
  };
}

export async function listUserPackages(userId: string): Promise<PackageListItem[]> {
  const packages = await prisma.package.findMany({
    where: { owners: { some: { userId } } },
    orderBy: { updatedAt: 'desc' },
    include: packageListInclude,
  });
  return packages.map(shapePackageListItem);
}

export async function findPublicUser(username: string) {
  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: { id: true, username: true, name: true, createdAt: true },
  });
  if (!user) throw new HttpError(404, `User "${username}" not found`);
  return user;
}

export async function getUserProfile(username: string) {
  const user = await findPublicUser(username);
  const packages = await listUserPackages(user.id);
  return {
    user: {
      username: user.username,
      displayName: user.name || null,
      createdAt: user.createdAt,
    },
    packages,
  };
}
