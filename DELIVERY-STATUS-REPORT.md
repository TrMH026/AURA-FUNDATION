# AURA Foundation — Delivery Status Report

This report compares the **Master Implementation Instruction (Parts 1–18)** with the code (`server.ts`, `server/`, `src/`) as checked on 2 January 2027. "Working" means the feature exists in the code. It is not an independent audit or certification.

| Module / Capability | Status | Notes |
| --- | --- | --- |
| **Part 1: Identity & MOA Alignment** | **Working** | Foundation name and 12 MOA objectives are on the site. Registration details must be entered by an administrator and show as pending until then. |
| **Part 2: Brand & Logo** | **Working** | Logo through `<AuraLogo />`, green/teal colours and Nakshi Kantha dividers. |
| **Parts 3 & 4: Navigation & Homepage** | **Working** | Header menus, site search (`Ctrl+K`), page titles and `/sitemap.xml`. There is no `<link rel="canonical">` tag. |
| **Part 5: Admin CMS & Gallery** | **Partly working** | Popup, hero, projects, updates, campaigns, indicators, documents, news, diaries, media library (10 MB, file content checked) and consented photo gallery exist. **The video gallery does not work**: the admin form exists, but the server cannot save videos and `/gallery` does not show them. |
| **Part 6: Map & Project Passports** | **Working** | District map, project pages with QR codes, and IATI 2.03 XML at `/api/public/iati.xml`. |
| **Parts 7, 10 & 11: Get Involved & Social Links** | **Partly working** | 10 enquiry channels, including Membership and Careers, and volunteer hours with approval. Facebook, LinkedIn, Instagram, YouTube and WhatsApp links are saved. **TikTok and X links are not saved, and there is no CV upload.** |
| **Part 8: Security & Backups** | **Working, needs server settings** | Scrypt passwords (12+ characters), required two-factor authentication, sign-in lockouts, 7 roles, encrypted personal and safeguarding data, chained audit log, bot check on public forms, rate limits, and encrypted backups. Backups need `FIELD_ENCRYPTION_KEY`; permanent storage on Cloud Run needs `GCS_BUCKET`. **There is no live security events feed.** See `SECURITY-REVIEW.md`. |
| **Part 9: Donations** | **Sandbox only** | The donation form, receipts, gift certificates, Zakat calculator, matching pledges and `/my-gift` exist. No payment provider is connected, so no money is collected online. |
| **Part 12: English / বাংলা** | **Partly working** | The switcher and `/bn` addresses cover the main pages and content with Bangla fields. Some text, including most of the admin panel, is English only. The choice is kept in the page address, not remembered between visits. |
| **Part 15: AI Assistant & Draft Helper** | **Needs `GEMINI_API_KEY`** | The key stays on the server, public answers use published records, and there are request limits and a monthly cost cap based on estimated usage. Personal data is removed automatically where recognised. These measures reduce prompt-injection risk but cannot remove it. |
| **Newsletter** | **Partly working** | Sign-ups and issues are recorded. No email service is connected, so confirmation links and digests are not sent. |
| **Part 18: Documentation & Tests** | **Working** | `README.md`, `SECURITY-REVIEW.md`, `ADMINISTRATOR-MANUAL.md` and this report. Type checks, tests and a build run on GitHub for each change to `main`, with CodeQL code scanning. There are no automated browser tests. |

## Needed Before Collecting Real Data or Donations
1. Set `GCS_BUCKET`, `FIELD_ENCRYPTION_KEY` and `ADMIN_PASSCODE` on the server, then create the first administrator.
2. Connect a licensed payment provider before accepting online donations.
3. Connect an email service before promising newsletters or email replies from the site.
4. Enter and check the legal registration details, policies and contact information.
