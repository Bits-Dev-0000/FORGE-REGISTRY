'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import FlameLogo from './FlameLogo';
import SearchForm from './SearchForm';

function navClass(active: boolean) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    active ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
  }`;
}

export default function Navbar() {
  const { data: session, isPending } = authClient.useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const user = session?.user;

  async function handleSignOut() {
    setSigningOut(true);
    await authClient.signOut();
    setSigningOut(false);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <FlameLogo className="h-8 w-8" />
          <span className="hidden items-baseline gap-1.5 sm:flex">
            <span className="text-base font-bold tracking-tight text-white">Forge Registry</span>
            <span className="rounded-md bg-ember-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ember-400">
              Ember
            </span>
          </span>
        </Link>

        <SearchForm compact />

        <nav className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link href="/search" className={navClass(pathname === '/search')}>
            Browse
          </Link>
          {isPending ? (
            <span className="h-8 w-20 animate-pulse rounded-lg bg-zinc-800" aria-hidden="true" />
          ) : user ? (
            <>
              <Link href="/dashboard" className={navClass(pathname === '/dashboard')}>
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100 disabled:opacity-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={navClass(pathname === '/login')}>
                Sign in
              </Link>
              <Link
                href="/login"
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
