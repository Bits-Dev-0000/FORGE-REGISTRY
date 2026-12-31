import Link from 'next/link';
import type { PackageListItem } from '@/lib/packages';
import { formatDate, formatNumber } from '@/lib/format';

export default function PackageCard({ pkg }: { pkg: PackageListItem }) {
  return (
    <Link
      href={`/packages/${encodeURIComponent(pkg.name)}`}
      className="group flex h-full flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 transition hover:border-ember-500/50 hover:bg-zinc-900"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="truncate font-mono text-base font-semibold text-white group-hover:text-ember-400">
          {pkg.name}
        </h3>
        {pkg.latestVersion && (
          <span className="shrink-0 rounded-md border border-zinc-700/80 bg-zinc-800/70 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
            v{pkg.latestVersion}
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-zinc-400">
        {pkg.description || 'No description provided.'}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-800/80 pt-3 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
            <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
          </svg>
          {formatNumber(pkg.downloads)}
        </span>
        <span>Updated {formatDate(pkg.updatedAt)}</span>
      </div>
    </Link>
  );
}
