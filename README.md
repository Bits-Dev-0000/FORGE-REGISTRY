# Forge Registry

The package registry for the **Ember** language and **Forge** toolchain. It provides a public package catalog and web UI, a developer dashboard for API tokens, and an authenticated HTTP API for publishing and downloading `.tar.gz` package archives.

- **Backend:** Node.js 22, Express 5, Prisma 6, PostgreSQL 16, Argon2id, API tokens, Zod validation, tar.gz archives with SHA-256 checksums.
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router. Dark zinc/orange "Ember" theme.
- **Deployment:** Docker Compose (PostgreSQL, backend, Nginx + static frontend, optional Certbot profile) with Nginx reverse proxy and Let's Encrypt TLS instructions.
- **API base path:** `/api/v1`

## Project layout

```text
forge-registry/
├── backend/                 Express API, Prisma schema and migrations, tests
│   ├── prisma/
│   └── src/
├── frontend/                React + Vite SPA, multi-stage Dockerfile
├── nginx/
│   ├── default.conf         HTTP reverse proxy + SPA (active config)
│   └── https.conf.example   HTTPS template for after certificate issuance
├── storage/packages/        Published archives (bind-mounted into backend)
├── docker-compose.yml
├── .env.example
└── LICENSE                  Apache-2.0
```

## Quick start (Docker Compose)

Requirements: Docker Engine with Compose v2.

```bash
cp .env.example .env
# Edit .env: set POSTGRES_PASSWORD and JWT_SECRET (e.g. `openssl rand -hex 32`)
docker compose up -d --build
docker compose ps
curl http://localhost/api/v1/health
```

Open `http://localhost` (or `http://<server-ip>`). The backend container runs `prisma migrate deploy` automatically before starting the API, so the schema is created on first boot. PostgreSQL is only reachable on the internal Compose network; the backend is not published to the host; only Nginx listens on ports 80 and 443.

Useful commands:

```bash
docker compose logs -f backend
docker compose restart backend
docker compose down            # keeps the db-data volume and ./storage archives
docker compose down -v         # also deletes the database volume (destructive)
```

### Local development without Docker

Requirements: Node.js 20+ (22 recommended) and a reachable PostgreSQL 16 database.

**Backend**

```bash
cd backend
npm install
cp .env.example .env           # Windows: copy .env.example .env
# Point DATABASE_URL at your PostgreSQL instance and set JWT_SECRET.
npm run prisma:generate
npm run prisma:migrate         # prisma migrate deploy
npm run dev                    # http://localhost:4000, watches for changes
```

Run the backend tests from `backend/`:

```bash
npm test
```

Backend defaults for local development: port `4000`, storage in `backend/storage/packages`, upload limit `10` MiB.

**Frontend**

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

Vite proxies `/api` to `http://localhost:4000`. In production the SPA calls the relative `/api/v1` path, which Nginx proxies to the backend.

## Deploying to a VPS

1. **DNS:** create an `A` (and optionally `AAAA`) record for your domain, e.g. `registry.example.com`, pointing at the VPS public IP. Wait for it to resolve before requesting a certificate.
2. **Firewall:** allow inbound TCP `22` (SSH), `80`, and `443`.
3. **Install Docker Engine + Compose v2** on the VPS and copy this repository to e.g. `/opt/forge-registry`.
4. **Configure:** `cp .env.example .env` and fill in `POSTGRES_PASSWORD`, `JWT_SECRET`, `CORS_ORIGIN`, and `REGISTRY_URL=https://registry.example.com`.
5. **Start over HTTP first** so the ACME webroot challenge can be served:

   ```bash
   docker compose up -d --build
   curl http://registry.example.com/api/v1/health
   ```

6. **Issue the certificate** (Let's Encrypt, HTTP-01 webroot):

   ```bash
   docker compose --profile tls run --rm certbot certonly \
     --webroot -w /var/www/certbot \
     -d registry.example.com \
     --email admin@example.com \
     --agree-tos --no-eff-email
   ```

   Certificates are written to `./certbot/conf/live/registry.example.com/`.

7. **Enable HTTPS:** copy the template, replace every `registry.example.com` with your domain (server names and certificate paths), then reload Nginx:

   ```bash
   cp nginx/https.conf.example nginx/default.conf
   # edit nginx/default.conf: registry.example.com -> your domain
   docker compose restart web
   ```

   `nginx/https.conf.example` redirects HTTP to HTTPS except for `/.well-known/acme-challenge/`, enables TLS 1.2/1.3 and HTTP/2, and keeps the `/api/` proxy and SPA fallback.

8. **Renewal:** Let's Encrypt certificates are valid for 90 days. `certbot renew` only renews when due. Add a daily cron job (or systemd timer) on the host, for example:

   ```cron
   17 3 * * * cd /opt/forge-registry && docker compose --profile tls run --rm certbot renew --webroot -w /var/www/certbot --quiet && docker compose exec -T web nginx -s reload
   ```

   Test renewal without changing anything:

   ```bash
   docker compose --profile tls run --rm certbot renew --dry-run
   ```

### Updating the deployment

```bash
git pull
docker compose up -d --build
```

The backend applies pending Prisma migrations on start. Published archives stay in `./storage` and the database stays in the `db-data` volume.

## Configuration

Root `.env` (copy from `.env.example`):

| Variable | Default | Notes |
|---|---|---|
| `POSTGRES_DB` | `forge_registry` | Database name. |
| `POSTGRES_USER` | `forge` | Database user. |
| `POSTGRES_PASSWORD` | required | Use letters/digits only (e.g. `openssl rand -hex 24`); Compose embeds it directly in `DATABASE_URL`, where punctuation would need URL encoding. |
| `JWT_SECRET` | required | Long random secret for session JWTs. Rotating it signs out all website sessions (API tokens are unaffected). |
| `JWT_EXPIRES_IN` | `30d` | Session token lifetime. |
| `MAX_UPLOAD_SIZE_MB` | `10` | Max archive upload size. If raised, also raise `client_max_body_size` in `nginx/default.conf`. |
| `CORS_ORIGIN` | `*` | Comma-separated allowed browser origins, or `*`. Same-origin deployments do not need to change this. |
| `REGISTRY_URL` | `http://localhost` | Public URL of the registry. |

Backend-only local variables are documented in `backend/.env.example` (`PORT`, `STORAGE_DIR`, and the values above).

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

The registry reads the archive as a stream without extracting it to disk and validates it:

- `forge.toml` must exist exactly once; it may be at the root or one directory deep.
- `README.md` at the same level is stored and rendered on the package page (truncated to 256 KiB).
- Symbolic links, hard links, absolute paths, drive paths, and `..` path segments are rejected.
- Limits: upload `MAX_UPLOAD_SIZE_MB` (default 10 MiB), total expanded size 100 MiB, `forge.toml` 128 KiB, `README.md` 256 KiB.
- The manifest follows Forge's `docs/MANIFEST.md` rules:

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
serde = "^1.0"                # optional table: valid package name -> non-empty requirement
```

`[build]` and other Forge sections are ignored by the registry. Dependency requirements are stored as trimmed strings; the Forge resolver interprets them later.

Publishing rules:

- The first publisher of a package name becomes its owner. Only owners may publish new versions or yank versions of that package.
- Versions are immutable. Re-publishing an existing version returns `409`; archives are written with exclusive-create so an existing file is never overwritten.
- Package metadata (description, repository, license, homepage) is updated from each successful publish.
- Yanking marks a version as yanked; it stays downloadable, but it is skipped when choosing `latestVersion` if a non-yanked version exists.

### Publish with an API token

1. Create an account at `/register` and sign in.
2. Open `/dashboard`, create an API token, and copy it immediately — the plaintext token is shown once.
3. Pack and upload:

```bash
tar -czf hello-ember-0.1.0.tar.gz -C hello-ember .
curl -X POST https://registry.example.com/api/v1/packages \
  -H "Authorization: Bearer frg_your_api_token_here" \
  -F "archive=@hello-ember-0.1.0.tar.gz"
```

The archive above packs the package contents at the root of the tarball. `tar -czf hello-ember-0.1.0.tar.gz hello-ember` (a single top-level directory) is also accepted.

Successful publish response (`201`):

```json
{
  "package": "hello-ember",
  "version": {
    "version": "0.1.0",
    "checksum": "sha256:...",
    "size": 12345,
    "edition": "2026",
    "yanked": false,
    "downloads": 0,
    "publishedAt": "2026-01-01T00:00:00.000Z",
    "description": "My first Ember package",
    "dependencies": { "serde": "^1.0" }
  }
}
```

### Download and verify

```bash
curl -fL -OJ https://registry.example.com/api/v1/packages/hello-ember/0.1.0/download

# Compare the metadata checksum (also sent as X-Checksum-Sha256) with the file:
curl -s https://registry.example.com/api/v1/packages/hello-ember/0.1.0
sha256sum hello-ember-0.1.0.tar.gz
```

### Forge CLI note

The current `forge` CLI has no HTTP publish command and no client for this API. `forge registry sync <url>` syncs a git-hosted directory registry (`index/*.toml`, `packages/*.emb`), which is separate from this HTTP registry. This project is the server/UI/API foundation; wiring `forge` commands to it is a future client change.

## API reference

All endpoints are under `/api/v1`. Request and response bodies are JSON unless noted. Authenticated endpoints accept `Authorization: Bearer <session JWT or API token>`; API tokens start with `frg_`. Errors use `{ "error": "message" }` (plus optional `details`).

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Liveness + database check. `200` `{ "status": "ok", "service": "forge-registry" }`, or `503` if the database is unavailable. |
| `POST` | `/auth/register` | — | Create an account. Body: `{ username, email, password, displayName? }`. Returns `201 { token, user }`. |
| `POST` | `/auth/login` | — | Log in with email or username. Body: `{ login, password }`. Returns `{ token, user }`. |
| `GET` | `/auth/me` | Bearer | Current user: `{ user }`. |
| `GET` | `/auth/tokens` | Bearer | List active API tokens: `{ tokens: [{ id, name, createdAt, lastUsedAt }] }`. |
| `POST` | `/auth/tokens` | Bearer | Create an API token. Body: `{ name }`. Returns `201 { token, apiToken }`; `token` is the plaintext `frg_...` value and is never returned again. |
| `DELETE` | `/auth/tokens/:id` | Bearer | Revoke a token. Returns `204`; `404` if not found or already revoked. |
| `GET` | `/packages` | — | List/search packages. Query: `q`, `page` (default 1), `limit` (default 20, max 50). Returns `{ packages, total, page, limit }`. |
| `POST` | `/packages` | Bearer | Publish a version. `multipart/form-data` with field `archive` (`.tar.gz`). Returns `201 { package, version }`; `400` invalid archive/manifest, `403` not an owner, `409` duplicate version. |
| `GET` | `/packages/:name` | — | Package detail: `{ package }` with `readme`, `owners`, and `versions` (each with dependencies). |
| `GET` | `/packages/:name/:version` | — | One version: `{ package, version }` including `readme`. |
| `GET` | `/packages/:name/:version/download` | — | Download the archive (increments the download counter). Headers: `Content-Type: application/gzip`, `Content-Disposition`, `X-Checksum-Sha256`. Yanked versions are still downloadable. |
| `POST` | `/packages/:name/:version/yank` | Bearer | Owner-only. Marks the version yanked (idempotent). Returns `{ package, version }`. |
| `GET` | `/users/:username` | — | Public profile and owned packages: `{ user: { username, displayName, createdAt }, packages }`. |
| `GET` | `/users/:username/packages` | — | Packages owned by the user: `{ packages }`. |

Account rules: username 3–32 characters (`[a-z0-9][a-z0-9_-]*`, input lowercased), valid email, password 8–128 characters. Passwords are hashed with Argon2id. API tokens are stored only as SHA-256 hashes; `lastUsedAt` is updated when a token authenticates a request. Rate limits: 1000 requests per 15 minutes per IP for `/api/v1`, and 30 per 15 minutes per IP for register/login.

Examples:

```bash
# Register and keep the returned session token
curl -s -X POST https://registry.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"ada","email":"ada@example.com","password":"correct-horse-battery"}'

# Create an API token
curl -s -X POST https://registry.example.com/api/v1/auth/tokens \
  -H "Authorization: Bearer $SESSION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"laptop"}'

# Yank a version
curl -s -X POST https://registry.example.com/api/v1/packages/hello-ember/0.1.0/yank \
  -H "Authorization: Bearer $API_TOKEN"
```

## Data and backups

Two things hold state and must be backed up together:

1. **PostgreSQL** in the named Docker volume `db-data` (users, tokens, package metadata, download counters).
2. **Archives** in `./storage/packages/<name>/<version>.tar.gz` plus the `./storage/tmp` upload scratch directory (no need to back up `tmp`).

Example backup on the VPS:

```bash
mkdir -p backups
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' | gzip > "backups/db-$(date +%F).sql.gz"
tar -czf "backups/storage-$(date +%F).tar.gz" storage/packages
```

Restore (with the stack running or after `docker compose up -d db`):

```bash
gunzip -c backups/db-YYYY-MM-DD.sql.gz | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
tar -xzf backups/storage-YYYY-MM-DD.tar.gz   # restores storage/packages
docker compose restart backend
```

The database and archive directory must come from the same point in time; a database row without its archive will return `404 Package archive is missing from storage` on download.

## Security notes and current limitations

- API tokens are hashed at rest and returned once; revoke them from the dashboard or `DELETE /auth/tokens/:id`.
- Published archives are validated as streams and never extracted; download paths are resolved inside the storage directory.
- Nginx proxies `/api/` to the backend over the private Compose network; only ports 80/443 are published.
- No email verification, password reset, package deletion, owner transfer, or multi-maintainer UI yet. The schema supports multiple owners, but the API currently assigns ownership to the first publisher only.
- Keep `.env`, `certbot/`, and backups private; `.gitignore` excludes `.env`, certificates, local storage contents, and build artifacts.

## License

Apache-2.0. See [LICENSE](LICENSE).
