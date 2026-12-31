'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import FlameLogo from '@/components/FlameLogo';
import { ErrorNotice } from '@/components/Feedback';

export default function LoginPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isPending && session?.user) router.replace('/dashboard');
  }, [isPending, session, router]);

  async function handleGoogleSignIn() {
    setError('');
    setSubmitting(true);
    try {
      const { error: authError } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/dashboard',
        errorCallbackURL: '/login',
      });
      if (authError) {
        setError(authError.message || 'Google sign-in failed. Try again.');
        setSubmitting(false);
      }
    } catch (err) {
      setError((err as Error).message || 'Google sign-in failed. Try again.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <div className="flex flex-col items-center text-center">
        <FlameLogo className="h-11 w-11" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">Welcome to Forge Registry</h1>
        <p className="mt-1 text-sm text-zinc-400">Sign in with Google to publish packages and manage API tokens.</p>
      </div>

      <div className="mt-8 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        {error && <ErrorNotice message={error} />}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting || isPending}
          className="flex w-full items-center justify-center gap-3 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
            />
          </svg>
          {submitting ? 'Redirecting to Google…' : 'Continue with Google'}
        </button>

        <p className="text-center text-xs text-zinc-500">
          New accounts are created automatically on first sign-in. Your Google name and email are used for your
          public profile.
        </p>
      </div>
    </div>
  );
}
