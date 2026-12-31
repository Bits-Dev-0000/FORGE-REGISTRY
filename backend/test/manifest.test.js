const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const tar = require('tar');
const { parseManifest, readArchive } = require('../src/services/manifest.service');

const VALID = `[package]
name = "ember-http"
version = "1.0.0"
edition = "2026"
description = "HTTP client library for Ember"
license = "MIT"
repository = "https://github.com/example/ember-http"

[dependencies]
ember-json = "^1.0"
`;

function manifest(overrides) {
  return VALID.replace('name = "ember-http"', `name = "${overrides.name ?? 'ember-http'}"`)
    .replace('version = "1.0.0"', `version = "${overrides.version ?? '1.0.0'}"`)
    .replace('edition = "2026"', `edition = "${overrides.edition ?? '2026'}"`);
}

async function makeArchive(files, { preservePaths = false, dot = false } = {}) {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'forge-archive-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await fs.promises.mkdir(path.dirname(full), { recursive: true });
    await fs.promises.writeFile(full, content);
  }
  const archive = path.join(os.tmpdir(), `forge-${crypto.randomUUID()}.tar.gz`);
  const entries = dot ? ['.'] : Object.keys(files);
  await tar.c({ gzip: true, cwd: dir, file: archive, portable: true, preservePaths }, entries);
  return archive;
}

test('parseManifest accepts a valid forge.toml', () => {
  const parsed = parseManifest(VALID);
  assert.equal(parsed.name, 'ember-http');
  assert.equal(parsed.version, '1.0.0');
  assert.equal(parsed.edition, '2026');
  assert.equal(parsed.description, 'HTTP client library for Ember');
  assert.deepEqual(parsed.dependencies, { 'ember-json': '^1.0' });
});

test('parseManifest accepts prerelease and build versions', () => {
  assert.equal(parseManifest(manifest({ version: '1.2.3-beta.1+build.5' })).version, '1.2.3-beta.1+build.5');
});

test('parseManifest rejects invalid manifests', () => {
  assert.throws(() => parseManifest('not = [toml'), /Invalid forge\.toml/);
  assert.throws(() => parseManifest(manifest({ name: 'Bad-Name' })), /package\.name/);
  assert.throws(() => parseManifest(manifest({ version: '1.0' })), /package\.version/);
  assert.throws(() => parseManifest(manifest({ edition: '  ' })), /package\.edition/);
  assert.throws(() => parseManifest('[package]\nname = "x"\n'), /Invalid forge\.toml/);
  assert.throws(
    () => parseManifest(VALID.replace('ember-json = "^1.0"', '"Bad Dep" = "^1.0"')),
    /dependency name/,
  );
  assert.throws(
    () => parseManifest(VALID.replace('ember-json = "^1.0"', 'ember-json = "  "')),
    /empty version requirement/,
  );
});

test('readArchive reads forge.toml and README.md from the archive root', async () => {
  const archive = await makeArchive({ 'forge.toml': VALID, 'README.md': '# ember-http\n' });
  try {
    const { manifest: parsed, readme } = await readArchive(archive);
    assert.equal(parsed.name, 'ember-http');
    assert.equal(readme, '# ember-http\n');
  } finally {
    await fs.promises.unlink(archive).catch(() => {});
  }
});

test('readArchive reads forge.toml nested in a single top-level directory', async () => {
  const archive = await makeArchive({
    'ember-http-1.0.0/forge.toml': VALID,
    'ember-http-1.0.0/README.md': '# nested\n',
    'ember-http-1.0.0/src/lib.emb': 'pub fn hi() {}\n',
  });
  try {
    const { manifest: parsed, readme } = await readArchive(archive);
    assert.equal(parsed.name, 'ember-http');
    assert.equal(readme, '# nested\n');
  } finally {
    await fs.promises.unlink(archive).catch(() => {});
  }
});

test('readArchive accepts archives packed from "." (tar -C dir .)', async () => {
  const archive = await makeArchive({ 'forge.toml': VALID, 'README.md': '# dot\n' }, { dot: true });
  try {
    const { manifest: parsed, readme } = await readArchive(archive);
    assert.equal(parsed.name, 'ember-http');
    assert.equal(readme, '# dot\n');
  } finally {
    await fs.promises.unlink(archive).catch(() => {});
  }
});

test('readArchive rejects archives without a manifest or with multiple manifests', async () => {
  const noManifest = await makeArchive({ 'README.md': '# nothing\n' });
  const twoManifests = await makeArchive({
    'forge.toml': VALID,
    'pkg/forge.toml': VALID,
  });
  try {
    await assert.rejects(() => readArchive(noManifest), (err) => err.status === 400);
    await assert.rejects(() => readArchive(twoManifests), (err) => err.status === 400);
  } finally {
    await Promise.all([noManifest, twoManifests].map((file) => fs.promises.unlink(file).catch(() => {})));
  }
});

test('readArchive rejects non-gzip input and unsafe paths', async () => {
  const bogus = path.join(os.tmpdir(), `forge-${crypto.randomUUID()}.tar.gz`);
  await fs.promises.writeFile(bogus, 'not an archive');
  try {
    await assert.rejects(() => readArchive(bogus), (err) => err.status === 400);
  } finally {
    await fs.promises.unlink(bogus).catch(() => {});
  }

  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'forge-escape-'));
  const archive = path.join(os.tmpdir(), `forge-${crypto.randomUUID()}.tar.gz`);
  await fs.promises.writeFile(path.join(dir, 'forge.toml'), VALID);
  await fs.promises.writeFile(path.join(path.dirname(dir), 'outside.txt'), 'escape');
  await tar.c({ gzip: true, cwd: dir, file: archive, preservePaths: true }, ['forge.toml', '../outside.txt']);
  try {
    await assert.rejects(() => readArchive(archive), (err) => err.status === 400);
  } finally {
    await fs.promises.unlink(archive).catch(() => {});
    await fs.promises.unlink(path.join(path.dirname(dir), 'outside.txt')).catch(() => {});
  }
});
