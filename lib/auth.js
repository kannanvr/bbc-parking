import crypto from 'crypto';
import { cookies } from 'next/headers';

const NAME = 'bbc_session';
const HOURS = 12;

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error('SESSION_SECRET is not set');
  return s;
};
const sign = (p) => crypto.createHmac('sha256', secret()).update(p).digest('base64url');
const hash = (v) => crypto.createHash('sha256').update(String(v)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));

// Usernames are fixed; passwords come from environment variables (never from the code)
export function checkLogin(username, password) {
  const users = { association: process.env.ASSOCIATION_PASSWORD, security: process.env.SECURITY_PASSWORD };
  const u = String(username || '').trim().toLowerCase();
  if (!Object.hasOwn(users, u) || !users[u] || !password) return null;
  return same(password, users[u]) ? u : null;
}

export async function startSession(user) {
  const payload = Buffer.from(JSON.stringify({ u: user, exp: Date.now() + HOURS * 3600e3 })).toString('base64url');
  (await cookies()).set(NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(NAME);
}

export async function getSession() {
  try {
    const v = (await cookies()).get(NAME)?.value;
    if (!v) return null;
    const [payload, sig] = v.split('.');
    if (!payload || !sig || !same(sig, sign(payload))) return null;
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return d.u && d.exp > Date.now() ? { user: d.u } : null;
  } catch {
    return null;
  }
}
