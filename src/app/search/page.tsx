import { listPackages, type PackageListItem } from '@/lib/packages';
import PackageCard from '@/components/PackageCard';
import Pagination from '@/components/Pagination';
import SearchForm from '@/components/SearchForm';
import { EmptyState, ErrorNotice } from '@/components/Feedback';

export const dynamic = 'force-dynamic';

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q || '').trim();
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 20;

  let packages: PackageListItem[] = [];
  let total = 0;
  let error = '';
  try {
    const result = await listPackages({ q: q || undefined, page, limit });
    packages = result.packages;
    total = result.total;
  } catch {
    error = 'Unable to load packages. Check the database connection and try again.';
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Browse packages</h1>
      <p className="mt-1 text-sm text-zinc-500">Search public Ember packages by name or description.</p>

      <div className="mt-6">
        <SearchForm defaultValue={q} placeholder="Search by name or description…" />
      </div>

      <div className="mt-8">
        {error ? (
          <ErrorNotice message={error} />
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
            <Pagination page={page} limit={limit} total={total} basePath="/search" q={q} />
          </>
        )}
      </div>
    </div>
  );
}
