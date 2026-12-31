import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import PackageCard from '../components/PackageCard';
import { EmptyState, ErrorNotice, Spinner } from '../components/Feedback';
import { formatDate } from '../utils/format';

export default function UserProfile() {
  const { username } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .getUser(username)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setData(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username, reloadKey]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Spinner label="Loading profile…" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <ErrorNotice message={error || 'User not found'} onRetry={error ? () => setReloadKey((key) => key + 1) : undefined} />
      </div>
    );
  }

  const { user, packages } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 sm:flex-row sm:items-center sm:p-7">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-ember-gradient text-2xl font-extrabold uppercase text-zinc-950">
          {user.username.slice(0, 1)}
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-white">{user.displayName || user.username}</h1>
          <p className="mt-0.5 font-mono text-sm text-zinc-400">@{user.username}</p>
          <p className="mt-2 text-sm text-zinc-500">
            Ember developer · Joined {formatDate(user.createdAt)} · {packages.length}{' '}
            {packages.length === 1 ? 'package' : 'packages'}
          </p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-bold tracking-tight text-white">Published packages</h2>
        <div className="mt-4">
          {packages.length === 0 ? (
            <EmptyState title="No packages yet">
              This developer has not published any packages to the registry.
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
