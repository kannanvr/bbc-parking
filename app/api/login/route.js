import { checkLogin, startSession } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req) {
  try {
    const { username, password } = await req.json().catch(() => ({}));
    const user = checkLogin(username, password);
    if (!user) {
      await new Promise((r) => setTimeout(r, 700)); // slows down password guessing
      return Response.json({ error: 'Incorrect username or password.' }, { status: 401 });
    }
    await startSession(user);
    return Response.json({ user });
  } catch (err) {
    console.error('Login error:', err.message);
    return Response.json({ error: 'Login is not set up on the server yet (check the environment variables).' }, { status: 500 });
  }
}
