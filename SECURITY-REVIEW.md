# Security & Privacy Review — AURA Foundation Platform

## 1. Access Control, RBAC & Administrative Authentication
- **Server-Side Authorization & TOTP 2FA**: Every `/api/admin/*` route enforces `requireAuth` (HMAC-signed session token validated against active `admin_sessions` with expiry and immediate server-side revocation on logout) plus `requireModulePermission('<module>')` backed by `canAccessAdminModule(role, module)`. RFC 6238 Authenticator App (TOTP) 2FA is mandatory: until it is set up, `requireAuth` allows a session only on `/api/auth/*`. Each code is accepted once, and single-use recovery codes are stored encrypted.
- **No Exposed Default Credentials & Brute-Force Lockout**: No default admin passwords exist in client code or database seeds. `/api/auth/claim-admin` allows a one-time atomic setup, and in production it requires the `ADMIN_PASSCODE` setup code. Session tokens are stored hashed, and a password change signs out all other sessions. Passwords use `crypto.scryptSync` + `crypto.timingSafeEqual`, and `/api/auth/login` + `/api/auth/verify-mfa` enforce progressive failed-attempt lockouts per account + IP.
- **In-Memory Session Tokens**: The React frontend stores bearer tokens strictly in React state (never `localStorage` or `sessionStorage`).
- **Editorial & Contributor Isolation**: Contributors (`Volunteer/Contributor`) are blocked server-side (`canTransitionWorkflow`) from approving/publishing articles or diaries, and `canModifyUploadedFile()` restricts their Media Library visibility and edit/delete actions strictly to files they uploaded.
- **Hash-Chained Tamper-Evident Audit Logs**: `audit_logs` records compute linked `SHA-256` digests (`prev_hash` + payload -> `entry_hash`) verified on load via `verifyAuditLogChain()`.

## 2. Public Endpoint Hardening, Transport Security & Rate Limiting
- **Reverse-Proxy Trust & Security Headers**: Express runs with `app.set('trust proxy', 1)` for accurate Cloud Run IP rate limiting, plus `Content-Security-Policy` (`object-src 'none'`, `base-uri 'self'`), conditional HSTS (`Strict-Transport-Security`), `X-Content-Type-Options: nosniff`, and `Referrer-Policy`.
- **Rate Limiting (`express-rate-limit`)**:
  - Authentication endpoints (`/api/auth/*`): `20` requests per minute per IP.
  - Public write forms (`/api/donations/process`, `/api/my-gift/*`, `/api/fundraisers`, `/api/volunteer-hours`, `/api/community-verifications`, `/api/newsletter/subscribe`, `/api/submissions`, `/api/safeguarding/report`): `30` requests per minute per IP.
  - Public AI Q&A (`/api/ai/ask`): `12` requests per minute per IP.
- **Anti-Automation & Validation**: Public inquiry, partner proposal, fundraiser, volunteer hours, community verification, safeguarding, and newsletter forms include hidden honeypot traps, explicit privacy consent checkboxes, and strict server-side payload sanitization (`sanitizeText`) and bounds validation.
- **XSS & URL Safety**: `isSafeUrl()` permits only relative `/` or `#` anchors and `http:` / `https:` / `mailto:` protocols—rejecting `javascript:`, `data:`, and `vbscript:` vectors. QR codes render via safe `data:image/svg+xml;utf8,...` `<img />` bindings with zero `dangerouslySetInnerHTML`.
- **Safe CSV Exports & File Uploads**: Public M&E indicator CSV exports escape leading formula characters (`=`, `+`, `-`, `@`) via `escapeCsvCell()`. Uploaded files validate extension, 10 MB size ceiling, binary magic-byte signatures (PNG, JPG, WEBP, GIF, PDF), compute `SHA-256` digests on published PDFs, and serve cleanly with `X-Content-Type-Options: nosniff`.

## 3. Data Minimization, Field Encryption & PII Protection
- **Authenticated Encryption at Rest (AES-256-GCM)**: Donor identity fields (`donor_name`, `donor_email`, `donor_phone`, `honouree_email`), safeguarding disclosures (`reporter_name`, `reporter_contact`, `incident_location`, `incident_date`, `description`), inquiries (`full_name`, `email`, `message`), volunteer and fundraiser organizer emails, and TOTP secrets are encrypted at rest via `encryptSensitiveText()` using `FIELD_ENCRYPTION_KEY`.
- **Whistleblower Governance Immutability**: `DELETE /api/admin/safeguarding/:id` returns HTTP 403; authorized officers preserve auditability via `Archived` status and `redactPii: true` PII erasure.
- **Zero Public PII**:
  - `GET /api/public/bootstrap` strips `donor_email`, `donor_phone`, `honouree_email`, `volunteer_email`, `organizer_email`, `submissions`, and `safeguarding_reports`. Community Voice (`community_verifications`) stores zero reporter identity fields and displays only moderator-verified records.
  - **Gift in Someone's Name**: Optional `honoureeEmail` is stored privately encrypted with the donation record and omitted from public APIs and printable certificates.
  - **Donor Self-Service (`/my-gift`)**: Looks up by unique `referenceCode`, verifies decrypted `donorEmail` with timing-safe `safeStringEqual()`, and never exposes PII publicly.
  - **Volunteer Hours Log**: Public responses project only `volunteerName`, `district`, `activityTitle`, `activityDate`, and `hours` for `Approved` entries; emails never leave `/api/admin/*`.
  - **Double Opt-In Newsletter**: Stores only `email`, `consentDate`, `status`, and cryptographic confirmation/unsubscribe tokens; double opt-in confirmation is required before `status` becomes `Confirmed`, and every newsletter record includes a tokenized one-click unsubscribe path (`/api/newsletter/unsubscribe/:token`).
  - **Photo Consent Gate**: `canPublishPhotoRecord` blocks publishing hero slides, projects, news articles, or field diaries with images unless `consentRecorded` is checked or `isIllustration` is explicitly set.

- **Encrypted Backups & Retention**: Daily AES-256-GCM backups (`server/backup.ts`) use a key derived from `FIELD_ENCRYPTION_KEY`; only a Super Administrator can create or download them, each action is audit logged, and restore is possible only from the server. `purgeExpiredData()` applies the `/privacy` retention periods, and SQLite `secure_delete` overwrites removed rows.

- **Cloud Run Storage**: With `GCS_BUCKET`, the database and uploads live in a private bucket (public access prevention, 7 days of older versions). Generation preconditions stop two instances from overwriting each other, and the server refuses to start if the bucket cannot be read or written.

## 4. Safe-by-Design AI Controls (`server/ai.ts`)
- **Secret Isolation**: `GEMINI_API_KEY` stays strictly in `process.env` on the Express server; zero AI keys or client SDK calls are bundled into browser JavaScript.
- **Retrieval Index Exclusion**: The public Q&A search index reads exclusively from published public records (`projects`, `field_diaries` where `status='Published'`, `news_items` where `status='Published'`, `documents` where `status='Published' AND confidential=0`, `policies`, and `legal_profile`). It never indexes `donations`, `submissions`, `safeguarding_reports`, `volunteer_hours`, `newsletter_subscribers`, or `admin_users`.
- **Prompt Injection Defense & Grounding**: `detectPromptInjection()` screens incoming questions for instruction-override attempts; retrieved records and user text are delimited cleanly inside untrusted user prompts with a strict system instruction that grants zero tool/database/admin capabilities and mandates citing exact URLs or responding *"I don't know, please contact us"* when unsupported.
- **Zero-PII AI Helper & Cost Cap**: `redactPiiForAi()` strips email addresses, Bangladeshi phone numbers, and 10–17 digit NID sequences before calling Gemini in `/api/admin/ai/draft`, AI outputs always return `status: 'Draft'`, and all token-estimated spend is metered inside `ai_usage_logs` against `AI_MONTHLY_COST_CAP_USD` without logging user IP addresses or question text.
