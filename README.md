# AURA Foundation — Official Institutional Website, Accountability Ledger & Admin CMS

AURA Foundation (**Action for Unity, Rights & Advancement**) is a bilingual (English / বাংলা) NGO accountability platform built with **React 19 + TypeScript + Vite + Tailwind CSS v4**, an **Express** server (`server.ts`), SQLite persistence (`better-sqlite3` in `data/aura.db`), and server-side **Gemini AI** integration (`@google/genai`).

---

## Core Capabilities

### 1. Public Transparency & Program Passports
- **District Project Passports (`/projects`, `/projects/:projectId`)**: Interactive district highlight cards filter active/planned projects and open detailed Project Passports separating Approved Budget, Funds Received, Committed, Transferred, Expenditure, and Remaining Balance.
- **Truthful Impact & Donor Growth (`/donate`, `/zakat`, `/my-gift`, `/fundraisers`)**:
  - **What Your Gift Does**: Dynamically renders outcome lines strictly from admin-configured `project_unit_costs` tied to real project budget lines—automatically hidden on projects with zero configured unit costs.
  - **Monthly Giving Default**: Defaults to *"Become a Sustainer"* with explicit automated gateway status disclosures and instant donor self-service cancellation via `/my-gift`.
  - **Signed Matching Gift Pledges**: Shown only when an administrator records a signed sponsor agreement with a reference code, end date, and cap.
  - **Gift in Someone's Name**: Optional Eid, Pohela Boishakh, birthday, honour, or memorial dedications with a printable bilingual certificate modal (`<HonoureeCertificateModal />`)—honouree emails are optional and never published.
  - **Expatriate Currency View (`BDT | USD | GBP`)**: Uses admin-set reference exchange rates with explicit rate dates and the notice *"Send support home, transparently"*.
  - **Personal Fundraising Pages (`/fundraisers`)**: Supporter-created pages linked to real projects are held in `Pending Approval` for moderator review before appearing publicly.
  - **Zakat Allocation Calculator (`/zakat`)**: Computes 2.5% Zakat against admin-marked `zakatEligible` active projects with direct pre-filled donation links.

### 2. Editorial Identity, Community & Institutional Trust
- **Broadsheet Visual System & Bangladeshi Motif**: Broadsheet Times New Roman headlines, thin editorial rules, drop caps, two-column desktop stories, `IntersectionObserver` count-ups/progress bars (disabled under `prefers-reduced-motion: reduce`), and teal/green **Nakshi Kantha** running-stitch SVG dividers.
- **Photo Consent Policy**: Hero slides, projects, news articles, and field diaries enforce recorded consent (`consentRecorded`) or explicit `"Illustration"` tagging before publication, showing place and date captions.
- **Institutional Portals**: Dedicated `/verify` (registration, NGOAB, tax, audit PDFs, and interactive SHA-256 receipt/certificate/document authenticity checker—displaying `"Pending"` when missing), `/governance` (executive committee bios + COI clearance badges + versioned policies), `/partners` (downloadable profiles, logo kit, concept notes, and rate-limited proposal requests), `/annual-report` (year-filtered dynamic print/PDF report), and `/privacy` (explicit donor/volunteer retention & deletion policy).
- **Rights Empowerment & Community Accountability**: Bilingual **Know Your Rights & Legal Aid Hub** (`/rights`) with verified Bangladesh emergency/legal aid helplines (`999`, `109`, `1098`, `16430`, `106`), zero-PII **Community Voice Delivery Verification Ledger** (`/community-voice`), Volunteer Hours Log (`/get-involved#hours`), bilingual Field Diaries (`/field-diaries`), IATI Standard 2.03 open-data XML export (`/api/public/iati.xml`), and Double Opt-In Monthly Digest Newsletter.

### 3. Safe Server-Side AI Integration (`server/ai.ts`)
- **Public Bilingual Q&A Assistant**: Grounded strictly via server-side retrieval over published pages, project passports, field diaries, public documents, policies, and legal identity—excluding all donor, volunteer, submission, and safeguarding records. Includes inline citations, `"I don't know, please contact us"` fallback outside sources, prompt-injection sanitization, per-IP rate limiting, and monthly USD cap enforcement.
- **Admin Staff Writing Helper**: Drafts bilingual updates or English ↔ Bangla translations inside the Field Diaries tab. Outputs always enter as `Draft` for human review, and accidental beneficiary PII (emails, phone numbers, NIDs) is stripped before calling Gemini.

---

## Environment Variables (`.env.example`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For AI Q&A & Draft Helper | — | Server-side Google GenAI API key (never exposed to browser) |
| `FIELD_ENCRYPTION_KEY` | Yes in production | Generated and stored in the database | Key (32+ characters) for AES-256-GCM encryption of personal data, TOTP secrets and backups. **No backups are made without it.** Keep a copy outside the server: neither data nor backups can be read without it |
| `GCS_BUCKET` | Yes on Cloud Run | — | Private Cloud Storage bucket for the database and uploads. Without it Cloud Run loses all records at every restart |
| `BACKUP_DIR` | Recommended off Cloud Run | `data/backups` | Folder for encrypted backups. Point it at a separate disk or mounted storage, so losing the server does not lose the backups |
| `ADMIN_PASSCODE` | For first setup | — | One-time setup code asked by `/admin` when the first Super Administrator is created. It is not a login password |
| `PORT` | Optional | `3000` | HTTP server listen port |
| `APP_URL` | Optional | `http://localhost:3000` | Canonical origin used for `robots.txt` and `sitemap.xml` |
| `PAYMENT_MODE` | Optional | `sandbox` | Payment processing mode (`sandbox` until licensed gateway activation) |
| `AI_MONTHLY_COST_CAP_USD` | Optional | `5.00` | Hard monthly spending ceiling in USD for server-side Gemini usage |

---

## Admin Control Panel Settings (`/admin`)

1. **Overview & Security**: Metrics summary, password updates, moving 2FA to a new phone, and encrypted backups (Super Administrator).
2. **Startup Program Popup**: Toggle startup modal visibility, auto-fill from a Project ID, and upload cover images.
3. **Hero Slider / Projects & Updates / News & Editorial**: Full CRUD with Photo Policy consent checkboxes and upload integration.
4. **Donor Growth & Rates (`growth`)**: Set USD/GBP reference rates + rate date, toggle international/recurring gateway status, manage Project Unit Costs (*"What your gift does"*), and record signed Matching Gift Pledges.
5. **Field Diaries & AI Helper (`diaries`)**: `Draft → Review → Approved → Published` officer diaries plus the server-side Staff AI Writing & Translation Helper.
6. **P2P Fundraisers (`fundraisers`), Volunteer Hours (`volunteers`) & Community Voice (`community-voice`)**: Approval and moderation queues for community fundraising pages, volunteer hours, and anonymous community delivery verifications.
7. **Monthly Digest (`newsletter`)**: View minimal subscriber list (`email` + `consentDate`) and log monthly project + financial digest dispatches.
8. **Media Library, Donations, Legal/Policies/Partners (COI status), Safeguarding Inbox (Encrypt + Redact PII & Archive), RBAC Users & Hash-Chained Audit Logs**.

---

## Local Development & Verification

```bash
npm install
npm test          # Runs pure business logic unit tests (node:test via tsx)
npm run lint      # TypeScript & Vite production type check
npm run build     # Builds client bundle into dist/
npm start         # Runs the production server; needs `npm run build` first
npm run dev       # Local development only: never expose it to the internet
```

---

## Two-Factor Authentication, Backups & Data Retention

- **2FA is mandatory** for every staff account. At first sign-in the panel asks for an authenticator app and shows eight single-use recovery codes. If someone loses both phone and codes, a Super Administrator uses **Team & RBAC → Reset 2FA**. If the only Super Administrator is locked out, run `npm run reset-2fa -- staff@email` on the server.
- **Backups** run at server start when the newest one is over 24 hours old, and are checked hourly after that. Each `.aurabk` file holds the database and all uploads, is encrypted, and is test-restored before it is kept. One copy per day is kept for seven days.
- **To restore**: stop the server, make sure `FIELD_ENCRYPTION_KEY` is the key the backup was made with, run `npm run restore -- path/to/file.aurabk`, then start the server. The previous data is moved to `data/before-restore-…`; delete that folder yourself once all is well. Repeat any deletion requests handled after the backup was made.
- **On Cloud Run, set `GCS_BUCKET`** (step-by-step guide in Turkish: [deploy/KURULUM-TR.md](deploy/KURULUM-TR.md)). Local files there vanish at every restart, so the bucket holds the database and uploads, and each request is answered only after its changes are saved. Run a single instance. Elsewhere, keep `data/` on a persistent disk.
- **Retention** (`purgeExpiredData`) applies the periods on `/privacy` hourly: donor details are anonymised after 7 years (active monthly donors are kept), volunteer details after 3 years, and newsletter addresses are deleted on unsubscribe. Amounts and approved hours stay. Contact and partnership forms have no published period yet, so they are kept.

---

## GitHub ↔ Google AI Studio

This repository is the source of truth. In AI Studio, use **Settings → GitHub**: **Pull Changes** before you start editing, **Push Changes** to a new branch when you finish, then merge through a pull request once CI passes. Never commit `data/` or `.env`: they hold donor records and encryption keys.
