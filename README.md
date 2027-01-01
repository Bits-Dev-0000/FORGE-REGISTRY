# Forge Registry

The package registry for the **Ember** language and **Forge** toolchain. It provides a public package catalog and web UI, a developer dashboard for API tokens, and an authenticated HTTP API for publishing and downloading `.tar.gz` package archives.

- **Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Prisma 7 (`@prisma/adapter-pg`), Neon Postgres.
- **Auth:** Better Auth with Google sign-in (session cookies). API tokens (`frg_...`) guard publish/yank from scripts and CI.
- **Storage:** package archives and metadata are stored in Neon Postgres, so the app runs on Vercel, Neon, or any Node.js host. No Docker, no local disk storage.
- **API base path:** `/api/v1`

## Quick start

Requirements: Node.js 20+ (22 recommended) and a Neon Postgres database.

### 1. Create the Neon database

1. Create a project at [neon.com](https://neon.com) (or use an existing one).
2. Open **Connect** and copy the connection string (use the pooled string).
3. Put it in `.env` as `DATABASE_URL` (keep `?sslmode=require`).

Create the tables with:

```bash
npm install
npm run prisma:push
```

Prisma 7 reads the schema path and `DATABASE_URL` from `prisma.config.ts`. The client is generated into `src/generated/prisma` by `npm install` (`postinstall`). Run `npm run prisma:generate` after you edit `prisma/schema.prisma`.

### 2. Google sign-in (Better Auth)

1. In the [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type **Web application**.
2. Add an authorized redirect URI: `http://localhost:3000/api/auth/callback/google`.
3. For production, add `https://<your-domain>/api/auth/callback/google` too.
4. Put the client ID and secret in `.env`.

### 3. Environment

Copy `.env.example` to `.env` and fill in:

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string (pooled, `sslmode=require`). |
| `BETTER_AUTH_SECRET` | Long random secret (32+ chars), e.g. `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Public URL of the app, e.g. `http://localhost:3000` or `https://registry.example.com`. |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID. |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret. |
| `MAX_UPLOAD_SIZE_MB` | Max archive upload size in MiB (default `10`). |

### 4. Run locally

```bash
npm run dev          # http://localhost:3000
npm run build        # production build
npm start            # production server on port 3000
npm run typecheck    # TypeScript check
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project** and import the repo. Next.js is detected automatically.
3. Add the same environment variables as above. Set `BETTER_AUTH_URL` to the final production URL (e.g. `https://registry.example.com`), not localhost.
4. Run `npm run prisma:push` once against the Neon database (from your machine with the production `DATABASE_URL`) to create the tables.
5. Add `https://<your-domain>/api/auth/callback/google` to the Google OAuth client.

Any Node.js host works the same way (`npm run build` then `npm start`).

## How sign-in works

- The **Continue with Google** button on `/login` starts Better Auth's Google OAuth flow.
- On first sign-in, Better Auth creates the user. A unique `username` is generated from the email address (for example `ada` or `ada-2`).
- Sessions are stored in the `sessions` table and sent as an HTTP-only cookie.
- The `/dashboard` page requires a session; it shows your API tokens and owned packages.

## Publishing packages

### Archive format and `forge.toml`

A publish archive is a gzip-compressed tar (`.tar.gz` or `.tgz`) with `forge.toml` at the archive root, or inside a single top-level directory:

```text
my-package-0.1.0.tar.gz
└── my-package/
    ├── forge.toml
    ├── README.md          # optional, shown on the package page
    └── src/...
```

The registry validates the archive without extracting it:

- `forge.toml` must exist exactly once; it may be at the root or one directory deep.
- `README.md` at the same level is stored and shown on the package page (truncated to 256 KiB).
- Symbolic links, hard links, absolute paths, drive paths, and `..` path segments are rejected.
- Limits: upload `MAX_UPLOAD_SIZE_MB` (default 10 MiB), total expanded size 100 MiB, `forge.toml` 128 KiB, `README.md` 256 KiB.

Manifest rules (`forge.toml`):

```toml
[package]
name = "hello-ember"          # ^[a-z][a-z0-9_-]*$
version = "0.1.0"             # MAJOR.MINOR.PATCH[-prerelease][+build]
edition = "2026"              # required, non-empty
description = "My first Ember package"   # optional, <= 1000 chars
repository = "https://example.com/repo"  # optional, <= 500 chars
license = "Apache-2.0"        # optional, <= 100 chars
homepage = "https://example.com"         # optional, <= 500 chars

[dependencies]
serde = "^1.0"                # optional: valid package name -> non-empty requirement
```

Publishing rules:

- The first publisher of a package name becomes its owner. Only owners may publish new versions, yank versions, or delete versions/packages.
- Versions are immutable. Re-publishing an existing version returns `409`.
- Package metadata (description, repository, license, homepage) is updated from each successful publish.
- Yanking marks a version as yanked; it stays downloadable, but it is skipped when choosing `latestVersion` if a non-yanked version exists.

### Publish with an API token

1. Sign in at `/login` and open `/dashboard`.
2. Create an API token and copy it immediately — the plaintext token is shown once.
3. Set `FORGE_TOKEN` and publish from the package directory:

```bash
$env:FORGE_TOKEN = "frg_your_api_token_here"   # PowerShell
export FORGE_TOKEN=frg_your_api_token_here     # bash
forge publish
```

`forge publish` packs the project without `.git`, `target`, and `.forge`, then uploads it. Bump `package.version` in `forge.toml` for each new release. You can also upload an archive directly with `curl`:

```bash
tar -czf hello-ember-0.1.0.tar.gz -C hello-ember .
curl -X POST https://registry.example.com/api/v1/packages \
  -H "Authorization: Bearer frg_your_api_token_here" \
  -F "archive=@hello-ember-0.1.0.tar.gz"
```

### Delete a version or package

```bash
forge delete hello-ember@0.1.0   # delete one version
forge delete hello-ember         # delete the whole package
```

Only package owners can delete.

### Download and verify

```bash
curl -fL -OJ https://registry.example.com/api/v1/packages/hello-ember/0.1.0/download

# Compare the metadata checksum (also sent as X-Checksum-Sha256) with the file:
curl -s https://registry.example.com/api/v1/packages/hello-ember/0.1.0
sha256sum hello-ember-0.1.0.tar.gz
```

### Forge CLI

`forge publish` uploads the current project to this registry. `forge delete <name>` or `forge delete <name>@<version>` removes a package or one version that you own. Both read the token from `FORGE_TOKEN`.

`forge add <name>`, `forge install`, and `forge update` use the same API. `forge install` unpacks each package into `.forge/deps/<name>/`, and `forge build`, `run`, `check`, `test`, and `doc` pass that folder to `emberc` so code can use `import <name>::<module>`. `forge registry sync <url>` is separate: it syncs a git-hosted directory registry (`index/*.toml`, `packages/*.emb`).

## API reference

All endpoints are under `/api/v1`. Request and response bodies are JSON unless noted. Authenticated endpoints accept either the Better Auth session cookie or `Authorization: Bearer <API token>`; API tokens start with `frg_`. Errors use `{ "error": "message" }`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Liveness + database check. `200` `{ "status": "ok", "service": "forge-registry" }`, or `503` if the database is unavailable. |
| `GET` | `/auth/tokens` | Session / token | List active API tokens: `{ tokens: [{ id, name, createdAt, lastUsedAt }] }`. |
| `POST` | `/auth/tokens` | Session / token | Create an API token. Body: `{ name }`. Returns `201 { token, apiToken }`; `token` is the plaintext `frg_...` value and is never returned again. |
| `DELETE` | `/auth/tokens/:id` | Session / token | Revoke a token. Returns `204`; `404` if not found or already revoked. |
| `GET` | `/packages` | — | List/search packages. Query: `q`, `page` (default 1), `limit` (default 20, max 50). Returns `{ packages, total, page, limit }`. |
| `POST` | `/packages` | Session / token | Publish a version. `multipart/form-data` with field `archive` (`.tar.gz`). Returns `201 { package, version }`; `400` invalid archive/manifest, `403` not an owner, `409` duplicate version. |
| `GET` | `/packages/:name` | — | Package detail: `{ package }` with `readme`, `owners`, and `versions` (each with dependencies). |
| `GET` | `/packages/:name/:version` | — | One version: `{ package, version }` including `readme`. |
| `GET` | `/packages/:name/:version/download` | — | Download the archive (increments the download counter). Headers: `Content-Type: application/gzip`, `Content-Disposition`, `X-Checksum-Sha256`. Yanked versions are still downloadable. |
| `POST` | `/packages/:name/:version/yank` | Session / token | Owner-only. Marks the version yanked (idempotent). Returns `{ package, version }`. |
| `DELETE` | `/packages/:name/:version` | Session / token | Owner-only. Deletes one version. Returns `{ ok, package, version }`; `403` not an owner, `404` not found. |
| `DELETE` | `/packages/:name` | Session / token | Owner-only. Deletes the package and all its versions. Returns `{ ok, package }`; `403` not an owner, `404` not found. |
| `GET` | `/users/:username` | — | Public profile and owned packages: `{ user: { username, displayName, createdAt }, packages }`. |
| `GET` | `/users/:username/packages` | — | Packages owned by the user: `{ packages }`. |

Examples:

```bash
# Create an API token from the dashboard session or with curl using a browser cookie.
# Publishing with the API token:
curl -s -X POST https://registry.example.com/api/v1/packages \
  -H "Authorization: Bearer $API_TOKEN" \
  -F "archive=@hello-ember-0.1.0.tar.gz"

# Yank a version
curl -s -X POST https://registry.example.com/api/v1/packages/hello-ember/0.1.0/yank \
  -H "Authorization: Bearer $API_TOKEN"
```

## Data and backups

Everything is stored in Neon Postgres:

- Better Auth tables: `users`, `sessions`, `accounts`, `verifications`.
- Registry tables: `api_tokens`, `packages`, `package_versions` (includes the archive bytes), `dependencies`, `package_owners`, `downloads`.

Use Neon's built-in backup/restore or `pg_dump` on the `DATABASE_URL` for backups.

## Security notes

- API tokens are stored only as SHA-256 hashes and returned once; revoke them from the dashboard.
- Published archives are validated as streams and stored in the database; they are never extracted to disk.
- Sessions are HTTP-only cookies managed by Better Auth.
- No email verification, password reset, owner transfer, or multi-maintainer UI yet. Package deletion is available through `forge delete` and the `DELETE` API endpoints. The schema supports multiple owners, but the API currently assigns ownership to the first publisher only.
- Keep `.env` private; `.gitignore` excludes it.

## License

Apache-2.0. See [LICENSE](LICENSE).
