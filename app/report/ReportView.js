'use client';
import { useState } from 'react';
import LogoutButton from '../LogoutButton';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

function span(mode, month, from, to) {
  if (mode === 'range') return { from, to };
  const [y, m] = month.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
}

export default function ReportView() {
  const [mode, setMode] = useState('month');
  const [month, setMonth] = useState(today().slice(0, 7));
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function call(xlsx) {
    const s = span(mode, month, from, to);
    if (!s.from || !s.to || (mode === 'month' && !month)) { setError('Choose the dates first.'); return; }
    setBusy(true); setError('');
    try {
      const res = await fetch(`/api/report?from=${s.from}&to=${s.to}${xlsx ? '&format=xlsx' : ''}`);
      if (res.status === 401) { window.location.href = '/login'; return; }
      if (!res.ok) throw new Error((await res.json()).error || 'Could not load the report.');
      if (xlsx) {
        const url = URL.createObjectURL(await res.blob());
        const a = Object.assign(document.createElement('a'), { href: url, download: `parking-report-${s.from}_to_${s.to}.xlsx` });
        a.click(); URL.revokeObjectURL(url);
      } else {
        setRows((await res.json()).rows);
      }
    } catch (e) { setError(e.message); setRows(null); }
    finally { setBusy(false); }
  }

  return (
    <main className="wide">
      <div className="topbar">
        <a href="/">← Back to notices</a>
        <LogoutButton />
      </div>
      <h1>Parking report</h1>
      <p className="sub">See every notice sent in a month or between two dates, or download it as Excel.</p>
      <div className="card">
        <div className="tabs" role="tablist">
          <button className={mode === 'month' ? 'tab on' : 'tab'} onClick={() => setMode('month')}>Monthly</button>
          <button className={mode === 'range' ? 'tab on' : 'tab'} onClick={() => setMode('range')}>Between dates</button>
        </div>
        <div className="controls">
          {mode === 'month' ? (
            <label>Month<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
          ) : (
            <>
              <label>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
              <label>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            </>
          )}
          <button onClick={() => call(false)} disabled={busy}>Show report</button>
          <button className="alt" onClick={() => call(true)} disabled={busy}>Download Excel</button>
        </div>
      </div>
      {error && <div className="msg err" role="alert">{error}</div>}
      {rows && (
        <div className="card">
          <p><strong>{rows.length}</strong> notice{rows.length === 1 ? '' : 's'} found</p>
          {rows.length > 0 && (
            <div className="scroll">
              <table>
                <thead><tr><th>Date &amp; time</th><th>Vehicle</th><th>Apartment</th><th>Resident</th><th>Raised by</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}><td>{r.date_time}</td><td>{r.vehicle}</td><td>{r.apartment}</td><td>{r.resident}</td><td>{r.raised_by}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
