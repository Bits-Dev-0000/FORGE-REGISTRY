export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-zinc-500" role="status">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-ember-500" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorNotice({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
      role="alert"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-red-400/40 px-2.5 py-1 text-xs font-medium text-red-100 transition hover:bg-red-500/20"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-14 text-center">
      <p className="text-base font-medium text-zinc-200">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-zinc-500">{children}</div>}
    </div>
  );
}
