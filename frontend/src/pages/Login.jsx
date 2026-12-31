import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorNotice } from '../components/Feedback';
import FlameLogo from '../components/FlameLogo';

const inputClass =
  'w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-ember-500 focus:ring-2 focus:ring-ember-500/25';

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ login: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from;
  const redirectTo = typeof from === 'string' && from.startsWith('/') ? from : '/dashboard';

  if (!loading && user) return <Navigate to={redirectTo} replace />;

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ login: form.login.trim(), password: form.password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <div className="flex flex-col items-center text-center">
        <FlameLogo className="h-11 w-11" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-zinc-400">Sign in to manage tokens and packages.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        {error && <ErrorNotice message={error} />}

        <div>
          <label htmlFor="login" className="mb-1.5 block text-sm font-medium text-zinc-300">
            Email or username
          </label>
          <input
            id="login"
            name="login"
            type="text"
            autoComplete="username"
            required
            autoFocus
            value={form.login}
            onChange={update('login')}
            className={inputClass}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-zinc-300">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={update('password')}
            className={inputClass}
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-ember-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-400">
        New to Forge Registry?{' '}
        <Link to="/register" className="font-medium text-ember-400 hover:text-ember-300">
          Create an account
        </Link>
      </p>
    </div>
  );
}
