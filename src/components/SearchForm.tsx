'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SearchForm({
  defaultValue = '',
  placeholder = 'Search packages…',
  compact = false,
}: {
  defaultValue?: string;
  placeholder?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/search?q=${encodeURIComponent(value)}` : '/search');
  }

  return (
    <form onSubmit={submit} className={compact ? 'relative hidden flex-1 md:block md:max-w-sm' : 'flex max-w-xl gap-2'}>
      <div className={compact ? '' : 'relative flex-1'}>
        <svg
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 ${
            compact ? 'h-4 w-4' : 'h-4 w-4 sm:h-5 sm:w-5'
          }`}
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
          placeholder={placeholder}
          aria-label="Search packages"
          className={
            compact
              ? 'w-full rounded-lg border border-zinc-800 bg-zinc-900/70 py-1.5 pl-9 pr-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-ember-500/60 focus:ring-2 focus:ring-ember-500/20'
              : 'w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-ember-500 focus:ring-2 focus:ring-ember-500/25'
          }
        />
      </div>
      <button
        type="submit"
        className={
          compact
            ? 'sr-only'
            : 'shrink-0 rounded-xl bg-ember-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400'
        }
      >
        Search
      </button>
    </form>
  );
}
