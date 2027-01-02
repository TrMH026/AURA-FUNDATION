# AURA Foundation — Administrator Operations Manual

Checked against the code on 2 January 2027. Features that do not work yet are listed in section 7.

## 1. Signing In & Securing Your Account (`/admin`)
1. **First-run setup**: Set `ADMIN_PASSCODE` on the server first. Open `/admin`, enter that code as the setup code, and create the first **Super Administrator**. It only works until that first account exists, and it is not a login password.
2. **Passwords**: 12 to 200 characters, with at least one letter and one digit.
3. **Two-factor authentication (required)**: Every account must set up an authenticator app (Google Authenticator, Authy, 1Password) before the admin panel opens. Save the recovery codes in a safe place. To move to a new phone, use **Overview & Security → Two-Factor Authentication → Set Up Again**.
4. **Sessions**: You are signed out after 24 hours. Five wrong attempts lock sign-in for 5 minutes, ten for 15 minutes.
5. **Team & RBAC (`users`)**: Only a Super Administrator can create accounts, change roles, reset passwords or reset a lost phone. No invitation email is sent: give the person their first password yourself, and ask them to change it.

| Role | Main access |
| --- | --- |
| `Super Administrator` | Everything, including accounts and backups |
| `Executive/Approver` | Everything except accounts and backups |
| `Program Manager` | Popup, projects, campaigns, impact, donor growth, documents, diaries, community queues, funding, submissions, media |
| `Finance Officer` | Donations, donor growth, documents, campaigns, media |
| `Communications Officer` | Popup, hero, news, diaries, fundraisers, newsletter, documents, submissions, media |
| `Project Officer` | Projects, impact, diaries, community voice, volunteer hours, documents, media |
| `Volunteer/Contributor` | News and diary drafts, and their own uploads. Cannot publish or change the gallery |

## 2. Managing Content & Media
- **Startup Program & Event Popup (`popup`)**: Turn it on or off, choose whether the program or the event shows first, link a Project ID, and set the event date, time, venue and the popup image.
- **Hero Slider (`hero`)**: Slides with text alignment, image position, overlay strength, two buttons, start/end dates and status.
- **Projects & Updates (`projects`)**: Budgets, expenditure, location and district (which place the project on the Bangladesh map), Zakat eligibility, donation acceptance, and field updates.
- **News and Field Diaries (`news`, `diaries`)**: Statuses are `Draft`, `Review`, `Approved`, `Scheduled`, `Published` and `Archived`. Staff other than contributors can also publish a new item directly.
- **Staff AI Helper (`diaries`)**: Suggests drafts and translations. Personal data it recognises is removed before the text is sent to Google Gemini, but this check is automatic and can miss things, so do not paste personal data. Read every draft before publishing.
- **Media & PDF Library (`media`)**: Images (`PNG`, `JPG`, `JPEG`, `JFIF`, `WEBP`, `GIF`, `BMP`) and PDFs, up to 10 MB each. Anyone who has a file's link can open it, so never upload private documents here.
- **Photo Gallery (`media`)**: Each photo needs an English caption and confirmed consent.
- **Video Gallery (`media`)**: Paste a YouTube or Vimeo video link, or an `https://` link ending in `.mp4`; video files cannot be uploaded here. Each published video needs an English title and confirmed consent, also after an edit. `Draft` videos are not public. Nothing loads from the video service until a visitor presses play.
- **Photo consent**: Before publishing a photo elsewhere, confirm recorded consent or mark it as an illustration.

## 3. Financial Transparency, Fundraising & Donor Growth
- **Donations & Ledger (`donations`)**: Set each record to `pending`, `verified`, `failed` or `refunded`. Mark a real payment `verified` only after you have seen the money in the account; the website does not check the bank for you. Sandbox records are tests, not received money.
- **Donor Growth & Rates (`growth`)**: USD and GBP reference rates with their date, "What Your Gift Does" unit costs, and signed matching pledges.
- **Moderation queues (`fundraisers`, `volunteers`, `community-voice`)**: Approve or reject supporter fundraisers, volunteer hours and community verifications.

## 4. Legal Profile, Social Channels & Policies (`governance`)
- Registration details, Executive Committee profiles with conflict-of-interest status, payment channels, policies and partners.
- Social links: Facebook, LinkedIn, Instagram, YouTube, WhatsApp, TikTok and X. Only filled-in links are shown on the site.

## 5. Submissions & Safeguarding
- **Submissions Inbox (`submissions`)**: Enquiries from the Get Involved, partner and verification forms. Statuses are `New`, `In Review`, `Responded` and `Archived`. The forms do not accept files: ask applicants to send a CV by email.
- **Safeguarding Inbox (`safeguarding`)**: Only for `Super Administrator` and `Executive/Approver`. Reports cannot be permanently deleted; use **Redact PII & Archive** to remove the reporter's identity.

## 6. Storage, Backups & Audit Logs
- **Permanent storage**: On Cloud Run (AI Studio Publish), set `GCS_BUCKET` before entering real data. Without it, all records, accounts and uploads are lost when the server restarts. See `deploy/KURULUM-TR.md`.
- **Encryption key**: Set `FIELD_ENCRYPTION_KEY` to a random text of at least 32 characters and keep a copy away from the server. Without it no backups are made, and the key protecting personal data sits in the same database as that data. If you lose the key, encrypted data and backups cannot be opened.
- **Backups (Super Administrator, `overview`)**: Click **Back Up Now**, then **Download**. Backups are encrypted and include the database and uploaded files. With `GCS_BUCKET` set there is no automatic daily backup file, so make and download one every week and store it outside Google Cloud. On a server with its own disk, one copy per day is kept for seven days.
- **Restoring**: A technician restores a backup with `npm run restore` while the server is stopped.
- **Audit Logs (`audit`)**: Show administrator actions, and a chain check that warns if an earlier record was altered.

## 7. Not Available Yet
- **Email**: No email service is connected. Newsletter sign-ups stay `Pending`, and **marking an issue as sent only records it**; nobody receives an email.
- **Online payments**: No live bKash, Nagad, SSLCommerz or card connection. The donation form runs in sandbox (test) mode.
- **CV uploads** and a **live security events screen** do not exist.
