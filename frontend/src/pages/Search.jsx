import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import PackageCard from '../components/PackageCard';
import Pagination from '../components/Pagination';
import { EmptyState, ErrorNotice, Spinner } from '../components/Feedback';

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [input, setInput] = useState(q);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setInput(q);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .listPackages({ q, page, limit: 20 })
      .then((result) => {
        if (!cancelled) setData(result);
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
  }, [q, page, reloadKey]);

  function submit(event) {
    event.preventDefault();
    const value = input.trim();
    setSearchParams(value ? { q: value } : {});
  }

  function goToPage(next) {
    const params = {};
    if (q) params.q = q;
    if (next > 1) params.page = String(next);
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const packages = data?.packages || [];
  const total = data?.total || 0;
  const limit = data?.limit || 20;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Browse packages</h1>
      <p className="mt-1 text-sm text-zinc-500">Search public Ember packages by name or description.</p>

      <form onSubmit={submit} className="mt-6 flex max-w-xl gap-2">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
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
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search by name or description…"
            aria-label="Search packages"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-ember-500 focus:ring-2 focus:ring-ember-500/25"
          />
        </div>
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-ember-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
        >
          Search
        </button>
      </form>

      <div className="mt-8">
        {loading ? (
          <Spinner label="Searching packages…" />
        ) : error ? (
          <ErrorNotice message={error} onRetry={() => setReloadKey((key) => key + 1)} />
        ) : packages.length === 0 ? (
          <EmptyState title={q ? `No packages match “${q}”` : 'No packages published yet'}>
            {q
              ? 'Try a different name or a broader search term.'
              : 'Once developers publish packages to the registry they will appear here.'}
          </EmptyState>
        ) : (
          <>
            <p className="text-sm text-zinc-500">
              {total} {total === 1 ? 'package' : 'packages'}
              {q && (
                <>
                  {' '}
                  for <span className="font-medium text-zinc-300">“{q}”</span>
                </>
              )}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg.name} pkg={pkg} />
              ))}
            </div>
            <Pagination page={page} limit={limit} total={total} onChange={goToPage} />
          </>
        )}
      </div>
    </div>
  );
}
