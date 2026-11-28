import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';

const norm = (v) => String(v ?? '').trim().toUpperCase().replace(/[\s\-_/]/g, '');

// Reads data/residents.xlsx (first sheet). Columns: Apartment | Resident Name | Email
export function findResident(apartment) {
  const file = path.join(process.cwd(), 'data', 'residents.xlsx');
  const wb = XLSX.read(fs.readFileSync(file), { type: 'buffer' });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  const get = (row, key) => {
    const k = Object.keys(row).find((c) => c.trim().toLowerCase() === key);
    return k ? String(row[k]).trim() : '';
  };
  return rows
    .map((r) => ({ apartment: get(r, 'apartment'), name: get(r, 'resident name'), email: get(r, 'email') }))
    .find((r) => norm(r.apartment) === norm(apartment) && r.email);
}
