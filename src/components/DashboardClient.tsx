'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import PackageCard from '@/components/PackageCard';
import { EmptyState, ErrorNotice, Spinner } from '@/components/Feedback';
import { formatDate } from '@/lib/format';
import type { PackageListItem } from '@/lib/packages';

interface TokenRecord {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

function CopyButton({ label = 'Copy', copied = false, onCopy }: { label?: string; copied?: boolean; onCopy: () => void }) {
  return (
    <button
      type="button"
      onClick={onCopy}
      className="shrink-0 rounded-md border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
    >
      {copied ? 'Copied!' : label}
    </button>
  );
}

export default function DashboardClient({
  user,
}: {
  user: { username: string; displayName: string | null; createdAt: string };
}) {
  const [origin, setOrigin] = useState('');

  const [tokens, setTokens] = useState<TokenRecord[]>([]);
  const [tokensLoading, setTokensLoading] = useState(true);
  const [tokensError, setTokensError] = useState('');
  const [tokenName, setTokenName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [newToken, setNewToken] = useState('');
  const [revokingId, setRevokingId] = useState('');
  const [copied, setCopied] = useState('');

  const [packages, setPackages] = useState<PackageListItem[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(true);
  const [packagesError, setPackagesError] = useState('');
  const [packagesReloadKey, setPackagesReloadKey] = useState(0);

  const publishCommand = `$env:FORGE_TOKEN = "<YOUR_API_TOKEN>"\ncd my-package\nforge publish`;
  const deleteCommand = `forge delete my-package@0.1.0   # delete one version\nforge delete my-package          # delete the whole package`;

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setTokensLoading(true);
    setTokensError('');
    api
      .listTokens()
      .then((data) => {
        if (!cancelled) setTokens(data?.tokens || []);
      })
      .catch((err) => {
        if (!cancelled) setTokensError(err.message);
      })
      .finally(() => {
        if (!cancelled) setTokensLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPackagesLoading(true);
    setPackagesError('');
    api
      .getUserPackages(user.username)
      .then((data) => {
        if (!cancelled) setPackages(data?.packages || []);
      })
      .catch((err) => {
        if (!cancelled) setPackagesError(err.message);
      })
      .finally(() => {
        if (!cancelled) setPackagesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user.username, packagesReloadKey]);

  const copyText = useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((current) => (current === key ? '' : current)), 1600);
    } catch {
      setCopied('');
    }
  }, []);

  async function handleCreateToken(event: React.FormEvent) {
    event.preventDefault();
    const name = tokenName.trim();
    if (!name) return;
    setCreateError('');
    setCreating(true);
    try {
      const data = await api.createToken(name);
      setTokens((current) => [data.apiToken, ...current]);
      setNewToken(data.token);
      setTokenName('');
    } catch (err) {
      setCreateError((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(token: TokenRecord) {
    if (!window.confirm(`Revoke API token "${token.name}"? Any scripts using it will stop working.`)) {
      return;
    }
    setTokensError('');
    setRevokingId(token.id);
    try {
      await api.revokeToken(token.id);
      setTokens((current) => current.filter((item) => item.id !== token.id));
    } catch (err) {
      setTokensError((err as Error).message);
    } finally {
      setRevokingId('');
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Dashboard</h1>
      <p className="mt-1 text-sm text-zinc-500">Manage your API tokens and published packages.</p>

      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ember-gradient text-lg font-extrabold uppercase text-zinc-950">
            {user.username.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-white">{user.displayName || user.username}</p>
            <p className="truncate font-mono text-sm text-zinc-400">@{user.username}</p>
            <p className="mt-0.5 text-xs text-zinc-500">Member since {formatDate(user.createdAt)}</p>
          </div>
        </div>
        <Link
          href={`/users/${encodeURIComponent(user.username)}`}
          className="shrink-0 text-sm font-medium text-ember-400 transition hover:text-ember-300"
        >
          View public profile →
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">API tokens</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Use a token with <code className="text-zinc-400">forge publish</code>, <code className="text-zinc-400">forge delete</code>,
              or the <code className="text-zinc-400">Authorization: Bearer</code> header to manage releases from scripts or CI.
            </p>
          </div>

          {newToken && (
            <div className="mt-5 rounded-xl border border-ember-500/40 bg-ember-500/10 p-4" role="status">
              <p className="text-sm font-semibold text-ember-300">Token created — copy it now</p>
              <p className="mt-1 text-xs text-zinc-400">
                This is the only time the full token will be shown. Store it somewhere safe.
              </p>
              <div className="mt-3 flex items-start gap-2">
                <code className="min-w-0 flex-1 break-all rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-ember-200">
                  {newToken}
                </code>
                <CopyButton copied={copied === 'new-token'} onCopy={() => copyText(newToken, 'new-token')} />
              </div>
              <button
                type="button"
                onClick={() => setNewToken('')}
                className="mt-3 text-xs font-medium text-zinc-400 underline-offset-2 transition hover:text-zinc-200 hover:underline"
              >
                I have saved this token
              </button>
            </div>
          )}

          <form onSubmit={handleCreateToken} className="mt-5 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="token-name" className="sr-only">
              Token name
            </label>
            <input
              id="token-name"
              name="tokenName"
              type="text"
              required
              maxLength={64}
              value={tokenName}
              onChange={(event) => setTokenName(event.target.value)}
              placeholder="e.g. CI publish token"
              className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-ember-500 focus:ring-2 focus:ring-ember-500/25"
            />
            <button
              type="submit"
              disabled={creating || !tokenName.trim()}
              className="shrink-0 rounded-lg bg-ember-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? 'Creating…' : 'Create token'}
            </button>
          </form>
          {createError && (
            <div className="mt-3">
              <ErrorNotice message={createError} />
            </div>
          )}

          <div className="mt-6">
            {tokensLoading ? (
              <Spinner label="Loading tokens…" />
            ) : tokensError && tokens.length === 0 ? (
              <ErrorNotice message={tokensError} />
            ) : tokens.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-800 px-4 py-6 text-center text-sm text-zinc-500">
                You have no active API tokens yet. Create one above to start publishing.
              </p>
            ) : (
              <ul className="divide-y divide-zinc-800/80 overflow-hidden rounded-xl border border-zinc-800">
                {tokensError && (
                  <li className="px-4 py-3">
                    <ErrorNotice message={tokensError} />
                  </li>
                )}
                {tokens.map((token) => (
                  <li key={token.id} className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900/40 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-100">{token.name}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        Created {formatDate(token.createdAt)} · Last used{' '}
                        {token.lastUsedAt ? formatDate(token.lastUsedAt) : 'never'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={revokingId === token.id}
                      onClick={() => handleRevoke(token)}
                      className="shrink-0 rounded-md border border-red-500/30 px-2.5 py-1 text-xs font-medium text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {revokingId === token.id ? 'Revoking…' : 'Revoke'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="text-lg font-bold tracking-tight text-white">Publish a release</h2>
          <ol className="mt-4 space-y-4 text-sm text-zinc-400">
            <li>
              <span className="font-medium text-zinc-200">1. Create a token</span>
              <p className="mt-0.5">Generate an API token to authenticate the upload.</p>
            </li>
            <li>
              <span className="font-medium text-zinc-200">2. Set the version</span>
              <p className="mt-0.5">
                Put <code className="text-zinc-300">Forge.toml</code> and your <code className="text-zinc-300">README.md</code>{' '}
                in the project root. Bump <code className="text-zinc-300">package.version</code> for each release.
                Published versions are immutable.
              </p>
            </li>
            <li>
              <span className="font-medium text-zinc-200">3. Publish with Forge</span>
              <div className="relative mt-2">
                <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-3 font-mono text-xs leading-relaxed text-zinc-300">
                  {publishCommand}
                </pre>
                <div className="mt-2 flex justify-end">
                  <CopyButton
                    label="Copy command"
                    copied={copied === 'publish-command'}
                    onCopy={() => copyText(publishCommand, 'publish-command')}
                  />
                </div>
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                <code className="text-zinc-400">forge publish</code> packs your project (without{' '}
                <code className="text-zinc-400">.git</code>, <code className="text-zinc-400">target</code>, and{' '}
                <code className="text-zinc-400">.forge</code>) and uploads it to{' '}
                <code className="text-zinc-400">POST {origin || 'https://forge-registry.vercel.app'}/api/v1/packages</code>.
                The same endpoint also accepts a tar.gz upload with{' '}
                <code className="text-zinc-400">curl -F archive=@...</code>.
              </p>
            </li>
            <li>
              <span className="font-medium text-zinc-200">4. Delete a release</span>
              <div className="relative mt-2">
                <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-3 font-mono text-xs leading-relaxed text-zinc-300">
                  {deleteCommand}
                </pre>
                <div className="mt-2 flex justify-end">
                  <CopyButton
                    label="Copy command"
                    copied={copied === 'delete-command'}
                    onCopy={() => copyText(deleteCommand, 'delete-command')}
                  />
                </div>
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Only package owners can delete. You can also yank one version from the package page.
              </p>
            </li>
          </ol>
        </section>
      </div>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">Your packages</h2>
            <p className="mt-1 text-sm text-zinc-500">Packages you own or maintain on Forge Registry.</p>
          </div>
          <button
            type="button"
            onClick={() => setPackagesReloadKey((key) => key + 1)}
            className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
          >
            Refresh
          </button>
        </div>

        <div className="mt-5">
          {packagesLoading ? (
            <Spinner label="Loading your packages…" />
          ) : packagesError ? (
            <ErrorNotice message={packagesError} onRetry={() => setPackagesReloadKey((key) => key + 1)} />
          ) : packages.length === 0 ? (
            <EmptyState title="You haven't published any packages yet">
              Follow the publish steps above to upload your first release.
            </EmptyState>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg.name} pkg={pkg} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
