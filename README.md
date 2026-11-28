# BBC City Park – Parking charge notice

Enter vehicle + apartment number -> email goes to the resident (from `data/residents.xlsx`) with the association copied. Each notice is logged in Neon Postgres for the monthly report.

## Resident list (Excel)
`data/residents.xlsx`, first sheet, columns: **Apartment | Resident Name | Email**.
To update: edit the file, commit and push to GitHub. Vercel redeploys automatically.

## Logins
- `association` (password in `ASSOCIATION_PASSWORD`): send notices and open `/report` (monthly or between two dates, as Excel).
- `security` (password in `SECURITY_PASSWORD`): send notices only.
Passwords are set only in Vercel environment variables, never in the code. Set `SESSION_SECRET` too.
The notices table is created automatically on first use; no setup command is needed.

## Run locally
    npm install
    cp .env.example .env.local   # fill in values
    npm run dev

## Deploy on Vercel
Push to GitHub, import in Vercel, add the variables from `.env.example`
(Neon adds the database variables itself), then deploy.
