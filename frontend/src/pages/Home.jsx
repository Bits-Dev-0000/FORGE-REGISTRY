import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import InstallCommand from '../components/InstallCommand';
import PackageCard from '../components/PackageCard';
import { ErrorNotice, Spinner } from '../components/Feedback';

const FEATURES = [
  {
    title: 'Discover packages',
    body: 'Search public Ember packages with dependency metadata, version history and ready-to-use install commands.',
    icon: (
      <path
        fillRule="evenodd"
        d="M9 3.5a5.5 5.5 0 1 0 3.4 9.8l3.65 3.65a.75.75 0 1 0 1.06-1.06l-3.65-3.65A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
        clipRule="evenodd"
      />
    ),
  },
  {
    title: 'Verified integrity',
    body: 'Every release is published as an immutable tar.gz archive with a SHA-256 checksum the Forge CLI verifies on download.',
    icon: (
      <path
        fillRule="evenodd"
        d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z"
        clipRule="evenodd"
      />
    ),
  },
  {
    title: 'Built for Forge',
    body: 'Publish with an API token from the dashboard or the Forge CLI, and let your team pull dependencies straight from the registry.',
    icon: (
      <path
        fillRule="evenodd"
        d="M3.28 2.22a.75.75 0 0 0-1.06 1.06l14.5 14.5a.75.75 0 1 0 1.06-1.06l-1.647-1.646a.5.5 0 0 0 .102-.09l4.25-4.5a.75.75 0 0 0 0-1.02l-4.25-4.5a.75.75 0 0 0-1.08 0l-2.65 2.806-4.224-4.223ZM10 6.25l3.5 3.75-3.5 3.75-1.146-1.228-1.06-1.06L10 6.25Z"
        clipRule="evenodd"
      />
    ),
  },
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .listPackages({ limit: 6 })
      .then((data) => {
        if (!cancelled) setPackages(data.packages || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : '/search');
  }

  return (
    <div>
      <section className="relative overflow-hidden border-b border-zinc-900">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 60% at 50% 0%, rgba(255,107,26,0.18) 0%, rgba(255,107,26,0.04) 45%, transparent 100%)',
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-ember-500/30 bg-ember-500/10 px-3 py-1 text-xs font-medium text-ember-300">
              <span className="h-1.5 w-1.5 rounded-full bg-ember-400" />
              The official registry for Ember packages
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              The home of <span className="text-ember-gradient">Ember packages</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Publish once. Install anywhere. Build with Ember. Forge Registry is the central place to discover,
              distribute and manage reusable libraries for the Ember language and Forge toolchain.
            </p>

            <form onSubmit={submitSearch} className="mx-auto mt-8 flex max-w-xl gap-2">
              <div className="relative flex-1">
                <svg
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M9 3.5a5.5 5.5 0 1 0 3.4 9.8l3.65 3.65a.75.75 0 1 0 1.06-1.06l-3.65-3.65A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
                    clipRule="evenodd"
                  />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search packages, e.g. ember-http"
                  aria-label="Search packages"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900/90 py-3.5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-ember-500 focus:ring-2 focus:ring-ember-500/25"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-ember-500 px-5 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
              >
                Search
              </button>
            </form>

            <div className="mx-auto mt-6 max-w-md">
              <InstallCommand command="forge add ember-http" />
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/search"
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
              >
                Browse packages
              </Link>
              <Link
                to={user ? '/dashboard' : '/register'}
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                {user ? 'Go to dashboard' : 'Publish a package'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Recently updated</h2>
            <p className="mt-1 text-sm text-zinc-500">Fresh releases from the Ember community.</p>
          </div>
          <Link to="/search" className="shrink-0 text-sm font-medium text-ember-400 transition hover:text-ember-300">
            View all →
          </Link>
        </div>

        <div className="mt-6">
          {loading ? (
            <Spinner label="Loading packages…" />
          ) : error ? (
            <ErrorNotice message={error} onRetry={() => setReloadKey((key) => key + 1)} />
          ) : packages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-12 text-center">
              <p className="text-base font-medium text-zinc-200">No packages published yet.</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                Be the first to share an Ember library. Create an account, generate an API token and upload your archive.
              </p>
              <Link
                to={user ? '/dashboard' : '/register'}
                className="mt-5 inline-block rounded-lg bg-ember-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
              >
                Publish the first package
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg.name} pkg={pkg} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-zinc-900 bg-zinc-900/20">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:grid-cols-3 sm:px-6">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ember-500/10 text-ember-400">
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  {feature.icon}
                </svg>
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
