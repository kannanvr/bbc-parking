'use client';
import { useState } from 'react';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Login failed.');
      window.location.href = '/';
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <main>
      <h1>BBC City Park<br />Parking notices</h1>
      <p className="sub">Please log in to continue.</p>
      <form onSubmit={onSubmit}>
        <label>Username<input name="username" autoComplete="username" autoCapitalize="none" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      {error && <div className="msg err" role="alert">{error}</div>}
    </main>
  );
}
