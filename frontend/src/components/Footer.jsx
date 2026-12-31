import { Link } from 'react-router-dom';
import FlameLogo from './FlameLogo';

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-zinc-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <FlameLogo className="h-5 w-5" />
          <span>
            <span className="font-semibold text-zinc-200">Forge Registry</span> — the home of Ember packages.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-500">
          <Link to="/search" className="transition-colors hover:text-zinc-200">
            Browse packages
          </Link>
          <a
            href="https://www.apache.org/licenses/LICENSE-2.0"
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-zinc-200"
          >
            Apache-2.0 License
          </a>
        </div>
      </div>
    </footer>
  );
}
