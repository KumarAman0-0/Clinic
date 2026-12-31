# Clinic Website (Uttar Pradesh, India)

**Live Demo (Vercel):** [https://clinic-website-delta-ashy.vercel.app](https://clinic-website-delta-ashy.vercel.app)

A mobile-first, compliance-oriented Next.js application for an outpatient clinic in Uttar Pradesh, India. Patients can view doctor profiles, services, fees, timings, and book an appointment token online without logging in. Clinic staff manage appointments, walk-ins, schedules, leave days, services, and clinic settings from a role-protected admin panel.

> **Disclaimer:** The live demo currently uses clearly labeled fictional sample data (`Gomti Family Clinic (Demo)`, `DEMO-CMO-UP-00000`, `DEMO-REG-000x`, `+91 00000 00000`, `.example` emails). Never publish demo or placeholder details to production. Before launch, replace all clinic details and confirm legal and regulatory compliance with your district CMO office or a qualified legal advisor (AYUSH and dental rules may differ).

## Screenshots

### Home Page (Desktop)
![Home Page Hero and Timetable](docs/screenshots/home-desktop.png)

### Full Home Page Overview
![Full Home Page Layout](docs/screenshots/home-full.png)

### Consulting Doctors (3-Color Editorial Cards)
![Doctors Page](docs/screenshots/doctors-desktop.png)

### Appointment Booking (Pill-Chip Flow)
![Appointment Booking Page](docs/screenshots/appointment-desktop.png)

### Mobile Responsive View & Stethoscope Refresh Loader
| Mobile (`390×844`) | Refresh Loading Animation |
| :---: | :---: |
| ![Mobile Home View](docs/screenshots/home-mobile.png) | ![Stethoscope Loading Animation](docs/screenshots/loading-animation.png) |

## Tech Stack

- **Frontend / Backend**: Next.js (App Router), TypeScript, Tailwind CSS, Route Handlers
- **Database**: PostgreSQL + Prisma ORM (timestamps stored in UTC, displayed in `Asia/Kolkata`)
- **Auth**: Auth.js (Credentials provider) for **staff only** (`admin`, `receptionist`)
- **Validation**: Zod on every API input
- **Abuse Protection**: Cloudflare Turnstile + rate limiting on public booking

## Quick Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Update `AUTH_SECRET` (`openssl rand -base64 32`), `DATABASE_URL`, and `SEED_ADMIN_PASSWORD` in `.env`.

3. **Start PostgreSQL (local Docker example)**
   ```bash
   docker compose up -d
   ```
   (Or point `DATABASE_URL` to a Supabase or Neon PostgreSQL database.)

4. **Apply database migrations (includes partial unique index)**
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```
   > **Important:** `prisma/migrations/20261231000000_init/migration.sql` creates the PostgreSQL partial unique index:
   > ```sql
   > CREATE UNIQUE INDEX "appointments_doctor_slot_active_key"
   >   ON "appointments" ("doctor_id", "slot_start")
   >   WHERE "status" <> 'cancelled';
   > ```
   > Always apply migrations with `prisma migrate deploy` (not only `prisma db push`) so this index is preserved in production.

5. **Seed placeholder clinic data & initial admin user**
   ```bash
   npm run prisma:seed
   ```

6. **Run the development server**
   ```bash
   npm run dev
   ```
   - Public site: `http://localhost:3000`
   - Staff login: `http://localhost:3000/admin/login`

## Verification & Tests

Run all unit tests and the real PostgreSQL (PGlite WASM) double-booking concurrency tests:

```bash
npm test
npm run typecheck
npm run build
```

The test suite verifies:
- Strict `YYYY-MM-DD` date validation and `Asia/Kolkata` ↔ UTC conversion across midnight boundaries
- Multi-shift daily slot generation, leave days, lead-time filtering, and off-schedule rejection
- Zod phone normalization, mandatory DPDP consent, schedule validation, cancel key hashing, rate limiting, and map/WhatsApp URL sanitization
- Partial unique index enforcement on simultaneous booking attempts (`23505` conflict → HTTP `409`), re-booking after cancellation, unique `(doctor_id, token_date, token_no)` constraint, and `clinic_settings` singleton check

## Key Routes

| Route | Purpose | Access |
| :--- | :--- | :--- |
| `/` | Home: clinic name, timings, phone, booking CTA | Public |
| `/doctors` | Doctor profile, qualification, council reg no., fee, weekly timings | Public |
| `/services` | Services, descriptions, and fees (INR) | Public |
| `/appointment` | Slot booking form, consent checkbox, token confirmation & cancel link | Public |
| `/appointment/cancel` | Confirmation button calling `POST /api/appointments/:id/cancel` | Cancel key |
| `/health` & `/health/[slug]` | Patient education articles with doctor attribution (no booking buttons) | Public |
| `/contact` | Address, HTTPS map embed, phone, WhatsApp click-to-chat | Public |
| `/privacy` | DPDP Act 2023 & 2025 Rules privacy & deletion request notice | Public |
| `/admin/login` | Staff sign-in | Public |
| `/admin/dashboard` | Daily token list, walk-in entry, status updates | Staff |
| `/admin/schedule` | Weekly OPD windows & leave dates | Admin only |
| `/admin/settings` | Clinic settings, CMO reg no., doctor profile, services, staff accounts, audit logs | Admin only |

## Compliance Checklist Before Launch

- [ ] Replace every `[Placeholder]` via `/admin/settings` and `lib/content.ts` (including `/health` articles and metadata in `app/layout.tsx`).
- [ ] Verify the **CMO Registration Number** and exact emergency notice (`"In an emergency call 108 or go to the nearest hospital."`) appear in the footer on every page.
- [ ] Keep `/health` articles reviewed and signed off by the doctor with name, qualification, and registration number — and keep **no booking button** on those pages.
- [ ] Do **not** add testimonials, patient reviews, before-after photos, success rates, "best" claims, discounts, or promotional offers (NMC advertising guidelines).
- [ ] Keep the booking form free of symptom / medical history inputs and do not upload Aadhaar, PAN, or registration documents to the site.
- [ ] Confirm privacy policy retention period and data-deletion contact details under the DPDP Act 2023 & DPDP Rules 2025.
- [ ] Configure real Cloudflare Turnstile keys (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`). Production fails closed if Turnstile is missing (unless `ALLOW_UNVERIFIED_BOOKINGS="true"` is explicitly set for isolated local testing).

## Production Deployment Notes

- **Hosting**: Deploy on **Vercel Pro** or your own **VPS** (Docker / Node + Nginx + HTTPS). Vercel's free Hobby plan is not intended for commercial use.
- **Rate Limiting on Serverless**: `lib/security.ts` uses an in-memory fixed-window limiter suited for a single VPS instance. For multi-instance serverless deployments (e.g., Vercel Pro), replace `checkRateLimit` with a shared store such as Upstash Redis.
- **Automated Daily Backups**:
  - Managed PostgreSQL (Supabase / Neon): enable automated daily backups / point-in-time recovery.
  - Self-hosted VPS: schedule a daily `pg_dump` cron job to encrypted off-site storage and periodically test restoring a backup.
- **Future SMS / WhatsApp Reminders**: Commercial SMS in India requires TRAI **DLT registration** (Principal Entity, Header, and Template IDs). Automated WhatsApp notifications require approved utility templates and opt-in.
- **Google Business Profile**: After deployment, verify the clinic's Google Business Profile with matching clinic name, address, phone number, timings, and website URL.
