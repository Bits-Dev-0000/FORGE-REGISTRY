import Link from 'next/link';

function pageHref(basePath: string, q: string, page: number) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (page > 1) params.set('page', String(page));
  const text = params.toString();
  return text ? `${basePath}?${text}` : basePath;
}

export default function Pagination({
  page,
  limit,
  total,
  basePath,
  q = '',
}: {
  page: number;
  limit: number;
  total: number;
  basePath: string;
  q?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;

  const buttonClass =
    'rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white';
  const disabledClass = 'pointer-events-none opacity-40';

  return (
    <nav className="mt-8 flex items-center justify-between gap-4" aria-label="Pagination">
      <Link
        href={pageHref(basePath, q, Math.max(1, page - 1))}
        aria-disabled={page <= 1}
        className={`${buttonClass} ${page <= 1 ? disabledClass : ''}`}
      >
        ← Previous
      </Link>
      <span className="text-sm text-zinc-500">
        Page <span className="font-medium text-zinc-200">{page}</span> of {pages}
      </span>
      <Link
        href={pageHref(basePath, q, Math.min(pages, page + 1))}
        aria-disabled={page >= pages}
        className={`${buttonClass} ${page >= pages ? disabledClass : ''}`}
      >
        Next →
      </Link>
    </nav>
  );
}
