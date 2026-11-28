import nodemailer from 'nodemailer';
import { sql, ensureTables } from '@/lib/db';
import { findResident } from '@/lib/residents';
import { getSession } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req) {
  try {
    if (!(await getSession())) return Response.json({ error: 'Please log in again.' }, { status: 401 });

    const { vehicle, apartment, raisedBy } = await req.json();
    const plate = String(vehicle || '').toUpperCase().replace(/[\s\-_]/g, '');
    if (!/^[A-Z0-9]{6,12}$/.test(plate)) return Response.json({ error: 'Enter a valid vehicle number.' }, { status: 400 });
    const apt = String(apartment || '').trim();
    if (!apt) return Response.json({ error: 'Enter the apartment number.' }, { status: 400 });
    const raiser = String(raisedBy || '').trim().slice(0, 60);
    if (raiser.length < 2) return Response.json({ error: 'Enter the name of the person raising this.' }, { status: 400 });

    let resident;
    try {
      resident = findResident(apt);
    } catch (err) {
      console.error('Excel read failed:', err.message);
      return Response.json({ error: 'Could not read data/residents.xlsx on the server.' }, { status: 500 });
    }
    if (!resident) {
      return Response.json({ error: `No resident found for apartment ${apt}. Check the number.` }, { status: 404 });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    const when = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
    const charge = process.env.PARKING_CHARGE;
    const shownPlate = String(vehicle).toUpperCase().trim();
    const text =
      `Dear ${resident.name || 'Resident'},\n\n` +
      `A parking charge has been recorded for vehicle ${shownPlate} ` +
      `linked to apartment ${resident.apartment} at BBC City Park on ${when}.\n` +
      `Raised by: ${raiser}\n\n` +
      (charge ? `Charge: ${charge}\n\n` : '') +
      `Please contact the association if you have any questions.\n\nBBC City Park Association`;

    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to: resident.email,
        cc: process.env.ASSOCIATION_EMAIL,
        subject: `Parking charge – ${shownPlate} (Apt ${resident.apartment})`,
        text,
      });
    } catch (err) {
      console.error('Mail failed:', err.message);
      return Response.json({ error: 'Email could not be sent: check the SMTP settings (host, port, user, app password) in Vercel.' }, { status: 502 });
    }

    try {
      await ensureTables();
      await sql`INSERT INTO notices (vehicle, apartment, sent_to, resident_name, raised_by)
                VALUES (${shownPlate}, ${resident.apartment}, ${resident.email}, ${resident.name}, ${raiser})`;
    } catch (err) {
      console.error('Notice log failed:', err.message);
    }

    return Response.json({ message: `Notice sent to apartment ${resident.apartment} and the association.` });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'Could not send the email. Please try again.' }, { status: 500 });
  }
}
