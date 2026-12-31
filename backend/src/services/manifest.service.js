const tar = require('tar');
const TOML = require('@iarna/toml');
const { z } = require('zod');
const { HttpError } = require('../utils/errors');

const NAME_PATTERN = /^[a-z][a-z0-9_-]*$/;
const VERSION_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const MAX_MANIFEST_BYTES = 128 * 1024;
const MAX_README_BYTES = 256 * 1024;
const MAX_EXTRACTED_BYTES = 100 * 1024 * 1024;

const manifestSchema = z.object({
  package: z.object({
    name: z
      .string()
      .regex(
        NAME_PATTERN,
        'package.name must start with a lowercase letter and use only lowercase letters, digits, "-" or "_"',
      ),
    version: z
      .string()
      .regex(VERSION_PATTERN, 'package.version must be MAJOR.MINOR.PATCH with optional -prerelease/+build'),
    edition: z.string().trim().min(1, 'package.edition is required'),
    description: z.string().max(1000, 'package.description must be at most 1000 characters').optional(),
    repository: z.string().trim().max(500).optional(),
    license: z.string().trim().max(100).optional(),
    homepage: z.string().trim().max(500).optional(),
  }),
  dependencies: z.record(z.string(), z.string()).optional().default({}),
});

function cleanOptional(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function parseManifest(text) {
  let parsed;
  try {
    parsed = TOML.parse(text);
  } catch (err) {
    throw new HttpError(400, `Invalid forge.toml: ${err.message}`);
  }

  const result = manifestSchema.safeParse(parsed);
  if (!result.success) {
    throw new HttpError(400, `Invalid forge.toml: ${result.error.issues[0].message}`);
  }

  const data = result.data;
  const dependencies = {};
  for (const [depName, requirement] of Object.entries(data.dependencies)) {
    if (!NAME_PATTERN.test(depName)) {
      throw new HttpError(400, `Invalid forge.toml: dependency name "${depName}" is not a valid package name`);
    }
    if (requirement.trim() === '') {
      throw new HttpError(400, `Invalid forge.toml: dependency "${depName}" has an empty version requirement`);
    }
    dependencies[depName] = requirement.trim();
  }

  return {
    name: data.package.name,
    version: data.package.version,
    edition: data.package.edition.trim(),
    description: cleanOptional(data.package.description) || '',
    repository: cleanOptional(data.package.repository),
    license: cleanOptional(data.package.license),
    homepage: cleanOptional(data.package.homepage),
    dependencies,
  };
}

function normalizeEntryPath(entryPath) {
  return entryPath.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
}

function isUnsafePath(entryPath) {
  if (!entryPath || entryPath.startsWith('/') || /^[A-Za-z]:/.test(entryPath)) return true;
  return entryPath.split('/').some((segment) => segment === '..');
}

/**
 * Read forge.toml (and README.md) from a .tar.gz without extracting anything to disk.
 * Supports forge.toml at the archive root or inside a single top-level directory.
 */
async function readArchive(filePath) {
  const wanted = new Map();
  let unsafeReason = null;
  let extractedBytes = 0;

  try {
    await tar.t({
      file: filePath,
      strict: true,
      onentry: (entry) => {
        const entryPath = normalizeEntryPath(entry.path);
        const segments = entryPath.split('/').filter(Boolean);

        // `tar -czf pkg.tar.gz -C dir .` starts with a root "./" directory entry.
        if (!segments.length) {
          entry.resume();
          return;
        }
        if (entry.type === 'SymbolicLink' || entry.type === 'Link') {
          unsafeReason = unsafeReason || `archive contains a link entry (${entry.path})`;
          entry.resume();
          return;
        }
        if (isUnsafePath(entryPath)) {
          unsafeReason = unsafeReason || `archive contains an unsafe path (${entry.path})`;
          entry.resume();
          return;
        }

        extractedBytes += Number(entry.size || 0);
        if (extractedBytes > MAX_EXTRACTED_BYTES) {
          unsafeReason = unsafeReason || 'archive expands beyond the allowed size';
          entry.resume();
          return;
        }

        const lower = entryPath.toLowerCase();
        const isManifest = lower === 'forge.toml' || (segments.length === 2 && lower.endsWith('/forge.toml'));
        const isReadme = lower === 'readme.md' || (segments.length === 2 && lower.endsWith('/readme.md'));
        if (entry.type !== 'File' || (!isManifest && !isReadme)) {
          entry.resume();
          return;
        }

        const record = {
          chunks: [],
          size: 0,
          limit: isManifest ? MAX_MANIFEST_BYTES : MAX_README_BYTES,
        };
        wanted.set(entryPath, record);
        entry.on('data', (chunk) => {
          if (record.size >= record.limit) return;
          const room = record.limit - record.size;
          const piece = chunk.length > room ? chunk.subarray(0, room) : chunk;
          record.chunks.push(piece);
          record.size += piece.length;
        });
        entry.on('error', () => {});
      },
    });
  } catch (err) {
    throw new HttpError(400, `Archive is not a valid .tar.gz file: ${err.message}`);
  }

  if (unsafeReason) throw new HttpError(400, `Invalid package archive: ${unsafeReason}`);

  const paths = [...wanted.keys()];
  const manifestCandidates = paths
    .filter((p) => {
      const lower = p.toLowerCase();
      return lower === 'forge.toml' || (lower.split('/').filter(Boolean).length === 2 && lower.endsWith('/forge.toml'));
    })
    .sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));

  if (manifestCandidates.length === 0) {
    throw new HttpError(400, 'Invalid package archive: forge.toml was not found at the archive root');
  }
  if (manifestCandidates.length > 1) {
    throw new HttpError(400, 'Invalid package archive: multiple forge.toml files found');
  }

  const manifestPath = manifestCandidates[0];
  const prefix = manifestPath.includes('/') ? `${manifestPath.split('/')[0]}/` : '';
  const manifestRecord = wanted.get(manifestPath);
  const manifest = parseManifest(Buffer.concat(manifestRecord.chunks).toString('utf8'));

  const readmePath = paths.find(
    (p) => p.toLowerCase() === `${prefix}readme.md`.toLowerCase(),
  );
  const readmeRecord = readmePath ? wanted.get(readmePath) : null;
  const readme = readmeRecord ? Buffer.concat(readmeRecord.chunks).toString('utf8') : null;

  return { manifest, readme };
}

module.exports = {
  NAME_PATTERN,
  VERSION_PATTERN,
  parseManifest,
  readArchive,
};
