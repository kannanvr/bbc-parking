import * as XLSX from 'xlsx';
import { sql, ensureTables } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export async function GET(req) {
  const session = await getSession();
  if (!session) return Response.json({ error: 'Please log in again.' }, { status: 401 });
  if (session.user !== 'association') return Response.json({ error: 'Only the association can view reports.' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  if (!DATE.test(from) || !DATE.test(to)) return Response.json({ error: 'Choose valid dates.' }, { status: 400 });
  if (from > to) return Response.json({ error: 'The "from" date must be on or before the "to" date.' }, { status: 400 });

  try {
    await ensureTables();
    // Dates are Indian Standard Time; "to" is included for the whole day
    const rows = await sql`
      SELECT to_char(sent_at AT TIME ZONE 'Asia/Kolkata', 'DD-Mon-YYYY HH24:MI') AS date_time,
             vehicle, apartment, COALESCE(resident_name, '') AS resident,
             COALESCE(raised_by, '') AS raised_by, sent_to AS email
      FROM notices
      WHERE sent_at >= (${from}::timestamp AT TIME ZONE 'Asia/Kolkata')
        AND sent_at <  ((${to}::timestamp + interval '1 day') AT TIME ZONE 'Asia/Kolkata')
      ORDER BY sent_at`;

    if (searchParams.get('format') !== 'xlsx') return Response.json({ rows });

    const byApt = {};
    rows.forEach((r) => { byApt[r.apartment] = (byApt[r.apartment] || 0) + 1; });
    const summary = Object.entries(byApt).sort((a, b) => b[1] - a[1])
      .map(([apartment, notices]) => ({ Apartment: apartment, Notices: notices }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map((r) => ({
      'Date & time': r.date_time, Vehicle: r.vehicle, Apartment: r.apartment,
      Resident: r.resident, 'Raised by': r.raised_by, Email: r.email,
    }))), 'Notices');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), 'By apartment');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    return new Response(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="parking-report-${from}_to_${to}.xlsx"`,
      },
    });
  } catch (err) {
    console.error('Report failed:', err.message);
    return Response.json({ error: 'Could not load the report. Check the database connection.' }, { status: 500 });
  }
}
