import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import InstallCommand from '../components/InstallCommand';
import { ErrorNotice, Spinner } from '../components/Feedback';
import { formatBytes, formatDate, formatNumber, shortChecksum } from '../utils/format';

function safeUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function ExternalLink({ href, children }) {
  const url = safeUrl(href);
  if (!url) return <span className="break-all text-zinc-400">{children}</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer noopener" className="break-all text-ember-400 hover:text-ember-300">
      {children}
    </a>
  );
}

export default function PackageDetail() {
  const { name } = useParams();
  const { user } = useAuth();
  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [yanking, setYanking] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .getPackage(name)
      .then((data) => {
        if (!cancelled) setPkg(data.package);
      })
      .catch((err) => {
        if (!cancelled) {
          setPkg(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [name, reloadKey]);

  async function handleYank(version) {
    if (!window.confirm(`Yank ${pkg.name}@${version}? Existing projects will keep working, but new installs should avoid it.`)) {
      return;
    }
    setActionError('');
    setYanking(version);
    try {
      await api.yankVersion(pkg.name, version);
      load();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setYanking('');
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Spinner label="Loading package…" />
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <ErrorNotice message={error || 'Package not found'} onRetry={error ? load : undefined} />
        <Link to="/search" className="mt-6 inline-block text-sm font-medium text-ember-400 hover:text-ember-300">
          ← Back to packages
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(user && pkg.owners.some((owner) => owner.username === user.username));
  const latest = pkg.versions.find((version) => version.version === pkg.latestVersion) || pkg.versions[0];
  const repository = safeUrl(pkg.repository);
  const homepage = safeUrl(pkg.homepage);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-bold tracking-tight text-white sm:text-3xl">{pkg.name}</h1>
              {pkg.latestVersion && (
                <span className="rounded-md border border-ember-500/30 bg-ember-500/10 px-2 py-0.5 font-mono text-xs font-medium text-ember-300">
                  v{pkg.latestVersion}
                </span>
              )}
              {isOwner && (
                <span className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-300">
                  You own this package
                </span>
              )}
            </div>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-300">
              {pkg.description || 'No description provided.'}
            </p>

            <div className="mt-6 max-w-lg">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Install with Forge</p>
              <InstallCommand command={`forge add ${pkg.name}`} />
            </div>

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-400">
              {repository && (
                <span>
                  <span className="text-zinc-500">Repository: </span>
                  <ExternalLink href={repository}>{pkg.repository}</ExternalLink>
                </span>
              )}
              {homepage && (
                <span>
                  <span className="text-zinc-500">Homepage: </span>
                  <ExternalLink href={homepage}>{pkg.homepage}</ExternalLink>
                </span>
              )}
              {pkg.license && (
                <span>
                  <span className="text-zinc-500">License: </span>
                  <span className="text-zinc-200">{pkg.license}</span>
                </span>
              )}
            </div>
          </div>

          <section className="mt-8">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold tracking-tight text-white">Versions</h2>
              <span className="text-sm text-zinc-500">
                {pkg.versions.length} {pkg.versions.length === 1 ? 'release' : 'releases'}
              </span>
            </div>
            {actionError && (
              <div className="mt-3">
                <ErrorNotice message={actionError} />
              </div>
            )}
            <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-zinc-900/80 text-xs uppercase tracking-wider text-zinc-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Version</th>
                      <th className="px-4 py-3 font-medium">Published</th>
                      <th className="px-4 py-3 font-medium">Size</th>
                      <th className="px-4 py-3 font-medium">Downloads</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 bg-zinc-900/30">
                    {pkg.versions.map((version) => (
                      <tr key={version.version} className={version.yanked ? 'opacity-60' : undefined}>
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-medium text-zinc-100">{version.version}</span>
                            {version.version === pkg.latestVersion && !version.yanked && (
                              <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                                Latest
                              </span>
                            )}
                            {version.yanked && (
                              <span className="rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-400">
                                Yanked
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-zinc-500">edition {version.edition}</p>
                         <code
                            className="mt-1 block text-[11px] text-zinc-500"
                            title={version.checksum}
                          >
                            {shortChecksum(version.checksum)}
                          </code>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-zinc-400">
                          {formatDate(version.publishedAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-zinc-400">
                          {formatBytes(version.size)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-zinc-400">
                          {formatNumber(version.downloads)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                          <div className="inline-flex items-center gap-2">
                            <a
                              href={api.downloadUrl(pkg.name, version.version)}
                              className="rounded-md border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:text-white"
                            >
                              Download
                            </a>
                            {isOwner && !version.yanked && (
                              <button
                                type="button"
                                disabled={yanking === version.version}
                                onClick={() => handleYank(version.version)}
                                className="rounded-md border border-red-500/30 px-2.5 py-1 text-xs font-medium text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {yanking === version.version ? 'Yanking…' : 'Yank'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {latest && Object.keys(latest.dependencies).length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-bold tracking-tight text-white">
                Dependencies <span className="text-sm font-normal text-zinc-500">of v{latest.version}</span>
              </h2>
              <ul className="mt-4 divide-y divide-zinc-800/80 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30 text-sm">
                {Object.entries(latest.dependencies).map(([depName, requirement]) => (
                  <li key={depName} className="flex items-center justify-between gap-4 px-4 py-3">
                    <span className="font-mono text-zinc-200">{depName}</span>
                    <code className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-ember-300">{requirement}</code>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-8">
            <h2 className="text-lg font-bold tracking-tight text-white">Documentation</h2>
            <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-6">
              {pkg.readme ? (
                <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-zinc-300">
                  {pkg.readme}
                </pre>
              ) : (
                <p className="text-sm text-zinc-500">
                  This package does not include a README.md in its latest release.
                </p>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Maintainers</h2>
            <ul className="mt-3 space-y-3">
              {pkg.owners.map((owner) => (
                <li key={owner.username} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ember-500/15 text-sm font-bold uppercase text-ember-400">
                    {owner.username.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/users/${encodeURIComponent(owner.username)}`}
                      className="block truncate text-sm font-medium text-zinc-100 hover:text-ember-400"
                    >
                      {owner.displayName || owner.username}
                    </Link>
                    <span className="block truncate text-xs text-zinc-500">@{owner.username}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Package stats</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Downloads</dt>
                <dd className="font-medium text-zinc-100">{formatNumber(pkg.downloads)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Releases</dt>
                <dd className="font-medium text-zinc-100">{pkg.versions.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">First published</dt>
                <dd className="font-medium text-zinc-100">{formatDate(pkg.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">Last updated</dt>
                <dd className="font-medium text-zinc-100">{formatDate(pkg.updatedAt)}</dd>
              </div>
            </dl>
          </div>

          {!user && (
            <div className="rounded-xl border border-ember-500/20 bg-ember-500/5 p-5">
              <p className="text-sm font-medium text-zinc-100">Maintain an Ember package?</p>
              <p className="mt-1 text-sm text-zinc-400">Create an account and publish releases with an API token.</p>
              <Link
                to="/register"
                className="mt-3 inline-block rounded-lg bg-ember-500 px-3 py-1.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
              >
                Get started
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
