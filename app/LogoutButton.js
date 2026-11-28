'use client';

export default function LogoutButton() {
  async function out() {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  }
  return <button className="alt small" onClick={out}>Log out</button>;
}
