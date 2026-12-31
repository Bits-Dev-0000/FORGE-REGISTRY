'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function YankButton({ name, version }: { name: string; version: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleYank() {
    if (
      !window.confirm(
        `Yank ${name}@${version}? Existing projects will keep working, but new installs should avoid it.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await api.yankVersion(name, version);
      router.refresh();
    } catch (err) {
      window.alert((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleYank}
      className="rounded-md border border-red-500/30 px-2.5 py-1 text-xs font-medium text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? 'Yanking…' : 'Yank'}
    </button>
  );
}
