import { useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FlameLogo from './FlameLogo';

function navClass({ isActive }) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
  }`;
}

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : '/search');
  }

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <FlameLogo className="h-8 w-8" />
          <span className="hidden items-baseline gap-1.5 sm:flex">
            <span className="text-base font-bold tracking-tight text-white">Forge Registry</span>
            <span className="rounded-md bg-ember-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ember-400">
              Ember
            </span>
          </span>
        </Link>

        <form onSubmit={submitSearch} className="relative hidden flex-1 md:block md:max-w-sm">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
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
            placeholder="Search packages…"
            aria-label="Search packages"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/70 py-1.5 pl-9 pr-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-ember-500/60 focus:ring-2 focus:ring-ember-500/20"
          />
        </form>

        <nav className="ml-auto flex items-center gap-1 sm:gap-2">
          <NavLink to="/search" className={navClass}>
            Browse
          </NavLink>
          {loading ? (
            <span className="h-8 w-20 animate-pulse rounded-lg bg-zinc-800" aria-hidden="true" />
          ) : user ? (
            <>
              <NavLink to="/dashboard" className={navClass}>
                Dashboard
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>
                Sign in
              </NavLink>
              <Link
                to="/register"
                className="rounded-lg bg-ember-500 px-3 py-1.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-ember-400"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
