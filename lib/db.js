import { neon } from '@neondatabase/serverless';

// Connects only when a request runs (not at build time).
export function sql(strings, ...values) {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Connect Neon to this Vercel project.');
  return neon(url)(strings, ...values);
}

// The notices log is created automatically, so no setup step is needed.
export async function ensureTables() {
  await sql`CREATE TABLE IF NOT EXISTS notices (
    id SERIAL PRIMARY KEY, vehicle TEXT NOT NULL, apartment TEXT NOT NULL,
    sent_to TEXT NOT NULL, sent_at TIMESTAMPTZ DEFAULT now())`;
  await sql`ALTER TABLE notices ADD COLUMN IF NOT EXISTS resident_name TEXT`;
  await sql`ALTER TABLE notices ADD COLUMN IF NOT EXISTS raised_by TEXT`;
}
