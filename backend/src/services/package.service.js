function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName || null,
    createdAt: user.createdAt,
  };
}

const packageListInclude = {
  versions: {
    orderBy: { publishedAt: 'desc' },
    select: { version: true, yanked: true, publishedAt: true, downloads: true },
  },
};

function totalDownloads(versions) {
  return versions.reduce((sum, version) => sum + (version.downloads || 0), 0);
}

function shapePackageListItem(pkg) {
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

function shapeVersion(version) {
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

function shapePackageDetail(pkg) {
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
      displayName: owner.user.displayName || null,
    })),
    versions: versions.map(shapeVersion),
  };
}

module.exports = {
  toPublicUser,
  packageListInclude,
  shapePackageListItem,
  shapeVersion,
  shapePackageDetail,
};
