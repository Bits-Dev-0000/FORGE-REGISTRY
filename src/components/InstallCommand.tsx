'use client';

import { useState } from 'react';

export default function InstallCommand({ command, className = '' }: { command: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={`flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 font-mono text-sm text-zinc-200 ${className}`}
    >
      <span className="select-none text-ember-500">$</span>
      <code className="flex-1 overflow-x-auto whitespace-nowrap">{command}</code>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 rounded-md border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}
