import { useState } from 'react';

export const LoginPage = ({ onLogin, error }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');

  const submit = async event => {
    event.preventDefault();
    setSubmitting(true);
    setLoginError('');
    try {
      await onLogin(email, password);
    } catch (loginFailure) {
      setLoginError(loginFailure instanceof Error ? loginFailure.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <form className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm" onSubmit={submit}>
        <p className="text-sm font-semibold text-emerald-700">HireLanka Care</p>
        <h1 className="mt-2 text-2xl font-bold">Administrator sign in</h1>
        <p className="mt-2 text-sm text-slate-500">Use an administrator account to continue.</p>
        {(loginError || error) && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{loginError || error}</p>}
        <label className="mt-6 block text-sm font-medium" htmlFor="email">Email</label>
        <input autoComplete="username" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" id="email" onChange={event => setEmail(event.target.value)} required type="email" value={email} />
        <label className="mt-4 block text-sm font-medium" htmlFor="password">Password</label>
        <input autoComplete="current-password" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" id="password" onChange={event => setPassword(event.target.value)} required type="password" value={password} />
        <button className="mt-6 w-full rounded-lg bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60" disabled={submitting} type="submit">
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
};
