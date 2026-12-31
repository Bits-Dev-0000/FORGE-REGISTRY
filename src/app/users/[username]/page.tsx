import { notFound } from 'next/navigation';
import { getUserProfile } from '@/lib/packages';
import { HttpError } from '@/lib/errors';
import PackageCard from '@/components/PackageCard';
import { EmptyState } from '@/components/Feedback';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function UserPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;

  let data;
  try {
    data = await getUserProfile(username);
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) notFound();
    throw err;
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
