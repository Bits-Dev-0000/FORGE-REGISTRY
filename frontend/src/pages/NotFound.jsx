import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-sm font-semibold uppercase tracking-widest text-ember-400">Error 404</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Page not found</h1>
      <p className="mt-4 text-base text-zinc-400">
        The page you are looking for does not exist, or the package or user may have been removed.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl bg-ember-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
        >
          Back to home
        </Link>
        <Link
          to="/search"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
        >
          Browse packages
        </Link>
      </div>
    </div>
  );
}
