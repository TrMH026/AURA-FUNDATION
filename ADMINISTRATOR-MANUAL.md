# AURA Foundation — Administrator Operations Manual

## 1. Signing In & Securing Your Account (`/admin`)
1. **First-Run Setup**: When no database staff accounts exist and `ADMIN_PASSCODE` is unset, navigate to `/admin` to register the initial **Super Administrator** with an 8+ character password containing letters and digits.
2. **Authenticator App (2FA / TOTP)**: Open **Overview & Security**, click **Set Up Authenticator App (2FA)**, scan the QR code in Google Authenticator / Authy / 1Password, and confirm with a 6-digit code.
3. **Role-Based Access Control (Team & RBAC)**: Super Administrators can invite or manage accounts across 7 scoped roles:
   - `Super Administrator`, `Executive/Approver`, `Program Manager`, `Finance Officer`, `Communications Officer`, `Project Officer`, `Volunteer/Contributor`.

## 2. Managing Content & Media
- **Startup Program & New Event Popup (`popup`)**: Toggle active state, switch between `program` or `event` highlights, link an active Project ID, set optional event date/venue/schedule, and upload a high-resolution banner image.
- **Hero Slider (`hero`)**: Upload slides, configure alignment, focal point (`top` / `center` / `bottom`), dark gradient overlay intensity, primary/secondary CTA links, active toggle, and Photo Consent policy verification.
- **Projects, Milestones & District Passports (`projects`)**: Create/update projects with approved budgets, expenditure, locations/districts (which populate the interactive Bangladesh Map automatically), Zakat eligibility, donation acceptance toggle, and 8-point field activity updates.
- **News, Field Diaries & Monthly Digest (`news`, `diaries`, `newsletter`)**: Write bilingual articles/diaries (`Draft -> Review -> Approved -> Published`), optionally use the server-side Staff AI Draft/Translation Helper (always outputs `Draft` with PII auto-redacted), and log monthly newsletter issues.
- **Media, Video & PDF Library (`media`)**:
  - Upload photos (`PNG`, `JPG`, `JPEG`, `JFIF`, `WEBP`, `GIF`, `BMP`) and PDFs (`<= 10 MB`).
  - Publish YouTube, Vimeo, or direct `.mp4` clips into the **Video Gallery Manager** for `/gallery`.

## 3. Financial Transparency, Fundraising & Donor Growth
- **Donations & Ledger (`donations`)**: Reconcile incoming receipts between `pending`, `verified`, `failed`, and `refunded`; public ledger figures update immediately once `verified`.
- **Donor Growth & Rates (`growth`)**: Configure BDT/USD/GBP reference exchange rates with date attribution, manage **"What Your Gift Does"** unit costs linked to specific projects, and record signed sponsor **Matching Gift Pledges**.
- **Moderation Queues (`fundraisers`, `volunteers`, `community-voice`)**: Approve or reject supporter-created P2P fundraiser pages, review volunteer hour claims before they add to the public counter, and moderate anonymous Community Voice verifications.

## 4. Legal Profile, Social Channels & Policies (`governance`)
- Maintain registration details (Authority, Registration No., Office, Verification Email, General Phone), **Executive Committee** bios & COI disclosures, versioned institutional policies, verified partners, and clickable social symbols (`Facebook`, `LinkedIn`, `Instagram`, `YouTube`, `WhatsApp`, `TikTok`, `X`).

## 5. Submissions, Private CVs & Safeguarding
- **Submissions Inbox (`submissions`)**: Review inquiries from Volunteering, Membership, Careers, Internships, Partnerships, CSR/Grants, Media, and Contact. When an applicant attaches an optional PDF CV (`<= 5 MB`), click **Download Private CV PDF** (fetched privately with your admin Bearer session; never publicly linked).
- **Confidential Safeguarding Inbox (`safeguarding`)**: Restricted to `Super Administrator` and `Executive/Approver`. Disclosures are encrypted at rest (`AES-256-GCM`). Permanent deletion is blocked—use **Redact PII & Archive** to strip reporter identity while retaining whistleblowing accountability.

## 6. Security Monitoring, Audit Logs & Database Backups (`audit`)
- Inspect live **Security Posture** metrics (field encryption key status, active admin sessions, monthly AI cost ceiling, env override status).
- Click **Create Backup Snapshot Now** to generate an integrity-consistent SQLite backup in `data/backups/` (14 most recent snapshots retained). Super Administrators can click **Download SQLite** to save an offline copy.
- Monitor live authentication/MFA/upload/access-denial events in **Security Events Monitor** and verify tamper-evident **Administrative Audit Logs** (`SHA-256 Chain Verified`).
