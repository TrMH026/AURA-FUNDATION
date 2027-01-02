import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import type {
  AdminRole,
  AdminUser,
  AuditLogEntry,
  Campaign,
  CommunityVerification,
  CurrencyCode,
  DocumentItem,
  DonationRecord,
  ExchangeRatesConfig,
  FieldDiaryEntry,
  FinancialBreakdown,
  FundingOpportunity,
  HeroSlide,
  HonoureeOccasion,
  ImpactIndicator,
  LegalProfile,
  MatchingPledge,
  NewsItem,
  NewsletterIssue,
  NewsletterSubscriber,
  GalleryPhoto,
  GalleryVideoItem,
  PartnerItem,
  PersonalFundraiser,
  PolicyItem,
  ProgramPopupConfig,
  Project,
  ProjectUnitCost,
  ProjectUpdate,
  SafeguardingReport,
  SubmissionItem,
  UploadedFileItem,
  VolunteerHourEntry,
} from '../src/shared/types.ts';
import { loadDatabase, setDatabaseSource } from './cloud-storage.ts';
import {
  computeAuditEntryHash,
  decryptSensitiveText,
  generateSafeId,
} from './security.ts';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'aura.db');
await loadDatabase(DB_PATH);
export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('secure_delete = ON'); // overwrite deleted personal data on disk
setDatabaseSource({
  serialize: () => db.serialize(),
  changes: () => db.prepare('SELECT total_changes()').pluck().get() as number,
});

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      mfa_enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hero_slides (
      id TEXT PRIMARY KEY,
      heading_en TEXT NOT NULL,
      heading_bn TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_bn TEXT NOT NULL,
      image_url TEXT NOT NULL,
      image_position TEXT NOT NULL DEFAULT 'center',
      primary_cta_label_en TEXT NOT NULL,
      primary_cta_label_bn TEXT NOT NULL,
      primary_cta_href TEXT NOT NULL,
      secondary_cta_label_en TEXT NOT NULL,
      secondary_cta_label_bn TEXT NOT NULL,
      secondary_cta_href TEXT NOT NULL,
      text_alignment TEXT NOT NULL DEFAULT 'left',
      overlay_intensity REAL NOT NULL DEFAULT 0.6,
      status TEXT NOT NULL DEFAULT 'Published',
      display_order INTEGER NOT NULL DEFAULT 1,
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS projects (
      project_id TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      program_area TEXT NOT NULL,
      status TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 1,
      location TEXT NOT NULL,
      district TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      short_description_en TEXT NOT NULL,
      short_description_bn TEXT NOT NULL,
      problem_statement TEXT NOT NULL,
      objectives_json TEXT NOT NULL,
      target_beneficiaries TEXT NOT NULL,
      project_manager TEXT NOT NULL,
      implementing_partners TEXT NOT NULL,
      funding_sources TEXT NOT NULL,
      approved_budget_bdt INTEGER NOT NULL DEFAULT 0,
      funding_received_bdt INTEGER NOT NULL DEFAULT 0,
      funding_committed_bdt INTEGER NOT NULL DEFAULT 0,
      funding_transferred_bdt INTEGER NOT NULL DEFAULT 0,
      expenditure_bdt INTEGER NOT NULL DEFAULT 0,
      activities_json TEXT NOT NULL,
      evaluation_results TEXT NOT NULL,
      image_url TEXT NOT NULL,
      last_updated TEXT NOT NULL,
      accepts_donations INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS project_updates (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      published_at TEXT NOT NULL,
      title TEXT NOT NULL,
      what_happened TEXT NOT NULL,
      where_happened TEXT NOT NULL,
      who_participated TEXT NOT NULL,
      objective TEXT NOT NULL,
      achieved TEXT NOT NULL,
      evidence TEXT NOT NULL,
      next_steps TEXT NOT NULL,
      author_name TEXT NOT NULL,
      image_url TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      project_id TEXT NOT NULL,
      objective_en TEXT NOT NULL,
      objective_bn TEXT NOT NULL,
      funding_target_bdt INTEGER NOT NULL DEFAULT 0,
      funds_received_bdt INTEGER NOT NULL DEFAULT 0,
      funds_allocated_bdt INTEGER NOT NULL DEFAULT 0,
      funds_utilized_bdt INTEGER NOT NULL DEFAULT 0,
      deadline TEXT NOT NULL,
      is_priority INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Published',
      last_financial_update TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS donations (
      id TEXT PRIMARY KEY,
      reference_code TEXT UNIQUE NOT NULL,
      idempotency_key TEXT UNIQUE NOT NULL,
      donation_type TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL,
      amount_bdt INTEGER NOT NULL,
      allocation_type TEXT NOT NULL,
      project_id TEXT,
      campaign_id TEXT,
      payment_method TEXT NOT NULL,
      status TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      public_acknowledgment INTEGER NOT NULL DEFAULT 0,
      donor_name TEXT NOT NULL,
      donor_email TEXT NOT NULL,
      donor_phone TEXT,
      sandbox_mode INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS impact_indicators (
      id TEXT PRIMARY KEY,
      program_area TEXT NOT NULL,
      project_id TEXT NOT NULL,
      district TEXT NOT NULL,
      reporting_year TEXT NOT NULL,
      beneficiary_group TEXT NOT NULL,
      indicator_type TEXT NOT NULL,
      title TEXT NOT NULL,
      definition TEXT NOT NULL,
      unit TEXT NOT NULL,
      baseline TEXT NOT NULL,
      target TEXT NOT NULL,
      actual_result TEXT NOT NULL,
      reporting_period TEXT NOT NULL,
      data_source TEXT NOT NULL,
      verification_method TEXT NOT NULL,
      verification_status TEXT NOT NULL,
      responsible_officer TEXT NOT NULL,
      last_updated TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      publication_date TEXT NOT NULL,
      reporting_period TEXT NOT NULL,
      version TEXT NOT NULL,
      file_size TEXT NOT NULL,
      language TEXT NOT NULL,
      status TEXT NOT NULL,
      summary TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_url TEXT,
      confidential INTEGER NOT NULL DEFAULT 0,
      project_id TEXT
    );

    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      approval_status TEXT NOT NULL,
      version TEXT NOT NULL,
      last_updated TEXT NOT NULL,
      summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS news_items (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      content_type TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      summary_bn TEXT NOT NULL,
      body_en TEXT NOT NULL,
      body_bn TEXT NOT NULL,
      location TEXT NOT NULL,
      publication_date TEXT NOT NULL,
      author TEXT NOT NULL,
      related_project_id TEXT,
      image_url TEXT NOT NULL,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Published'
    );

    CREATE TABLE IF NOT EXISTS partners (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      recognition_authorized INTEGER NOT NULL DEFAULT 1,
      description TEXT NOT NULL,
      website_url TEXT NOT NULL,
      verified_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS funding_opportunities (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      donor_type TEXT NOT NULL,
      organization TEXT NOT NULL,
      deadline TEXT NOT NULL,
      stage TEXT NOT NULL,
      focal_officer TEXT NOT NULL,
      notes TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      tracking_code TEXT UNIQUE NOT NULL,
      form_type TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      organization TEXT NOT NULL,
      district TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      consent_given INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS safeguarding_reports (
      id TEXT PRIMARY KEY,
      reference_code TEXT UNIQUE NOT NULL,
      concern_type TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 1,
      reporter_name TEXT NOT NULL,
      reporter_contact TEXT NOT NULL,
      incident_location TEXT NOT NULL,
      incident_date TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Received',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_photos (
      id TEXT PRIMARY KEY,
      image_url TEXT NOT NULL,
      caption_en TEXT NOT NULL,
      caption_bn TEXT NOT NULL,
      photo_place TEXT NOT NULL,
      photo_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_videos (
      id TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      category TEXT NOT NULL,
      video_url TEXT NOT NULL,
      location TEXT NOT NULL,
      recorded_date TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_bn TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_files (
      id TEXT PRIMARY KEY,
      file_name TEXT UNIQUE NOT NULL,
      original_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      url TEXT NOT NULL,
      uploaded_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_unit_costs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      budget_line_label TEXT NOT NULL,
      unit_amount_bdt INTEGER NOT NULL,
      outcome_en TEXT NOT NULL,
      outcome_bn TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS matching_pledges (
      id TEXT PRIMARY KEY,
      project_id TEXT,
      sponsor_name TEXT NOT NULL,
      pledge_title_en TEXT NOT NULL,
      pledge_title_bn TEXT NOT NULL,
      signed_agreement_ref TEXT NOT NULL,
      signed_date TEXT NOT NULL,
      cap_bdt INTEGER NOT NULL,
      matched_so_far_bdt INTEGER NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS personal_fundraisers (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      project_id TEXT NOT NULL,
      organizer_name TEXT NOT NULL,
      organizer_email TEXT NOT NULL,
      organizer_district TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      story_en TEXT NOT NULL,
      story_bn TEXT NOT NULL,
      goal_bdt INTEGER NOT NULL,
      raised_bdt INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Pending Approval',
      moderation_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      approved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS volunteer_hours (
      id TEXT PRIMARY KEY,
      volunteer_name TEXT NOT NULL,
      volunteer_email TEXT NOT NULL,
      project_id TEXT,
      district TEXT NOT NULL,
      activity_title TEXT NOT NULL,
      activity_date TEXT NOT NULL,
      hours REAL NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending',
      reviewed_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS field_diaries (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      entry_date TEXT NOT NULL,
      location TEXT NOT NULL,
      officer_name TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      body_en TEXT NOT NULL,
      body_bn TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      photo_place TEXT NOT NULL DEFAULT '',
      photo_date TEXT NOT NULL DEFAULT '',
      consent_recorded INTEGER NOT NULL DEFAULT 1,
      is_illustration INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Draft',
      ai_assisted_draft INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      consent_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      confirm_token TEXT NOT NULL,
      unsubscribe_token TEXT UNIQUE NOT NULL,
      confirmed_at TEXT,
      unsubscribed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS newsletter_issues (
      id TEXT PRIMARY KEY,
      month_label TEXT NOT NULL,
      subject_en TEXT NOT NULL,
      subject_bn TEXT NOT NULL,
      project_update_id TEXT,
      project_update_summary_en TEXT NOT NULL,
      project_update_summary_bn TEXT NOT NULL,
      financial_summary_en TEXT NOT NULL,
      financial_summary_bn TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Draft',
      sent_at TEXT,
      recipient_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_verifications (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      district TEXT NOT NULL,
      union_or_area TEXT NOT NULL,
      delivered_as_stated TEXT NOT NULL,
      rating INTEGER NOT NULL,
      feedback TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending Review',
      moderator_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage_monthly (
      month_key TEXT PRIMARY KEY,
      spent_usd REAL NOT NULL DEFAULT 0,
      requests_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id TEXT PRIMARY KEY,
      month_key TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      model TEXT NOT NULL,
      input_chars INTEGER NOT NULL,
      output_chars INTEGER NOT NULL,
      estimated_cost_usd REAL NOT NULL,
      status_code INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const safeAlterColumns = [
    'ALTER TABLE admin_users ADD COLUMN totp_secret TEXT',
    'ALTER TABLE admin_users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE admin_users ADD COLUMN totp_recovery TEXT',
    'ALTER TABLE documents ADD COLUMN file_url TEXT',
    "ALTER TABLE documents ADD COLUMN sha256 TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE hero_slides ADD COLUMN photo_place TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE hero_slides ADD COLUMN photo_date TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE hero_slides ADD COLUMN consent_recorded INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE hero_slides ADD COLUMN is_illustration INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE projects ADD COLUMN zakat_eligible INTEGER NOT NULL DEFAULT 1',
    "ALTER TABLE projects ADD COLUMN photo_place TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE projects ADD COLUMN photo_date TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE projects ADD COLUMN consent_recorded INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE projects ADD COLUMN is_illustration INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE news_items ADD COLUMN photo_place TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE news_items ADD COLUMN photo_date TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE news_items ADD COLUMN consent_recorded INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE news_items ADD COLUMN is_illustration INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE partners ADD COLUMN logo_url TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE partners ADD COLUMN project_id TEXT',
    "ALTER TABLE partners ADD COLUMN start_date TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE partners ADD COLUMN end_date TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE partners ADD COLUMN permission_ref TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE policies ADD COLUMN approval_date TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE donations ADD COLUMN exchange_rate_used REAL DEFAULT 1',
    'ALTER TABLE donations ADD COLUMN is_zakat INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE donations ADD COLUMN occasion TEXT NOT NULL DEFAULT 'none'",
    "ALTER TABLE donations ADD COLUMN honouree_name TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE donations ADD COLUMN honouree_email TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE donations ADD COLUMN honouree_message TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE donations ADD COLUMN certificate_code TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE donations ADD COLUMN recurring_cancelled_at TEXT',
    'ALTER TABLE donations ADD COLUMN matched_pledge_id TEXT',
    'ALTER TABLE donations ADD COLUMN matched_amount_bdt INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE donations ADD COLUMN fundraiser_slug TEXT',
    'ALTER TABLE safeguarding_reports ADD COLUMN redacted INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE audit_logs ADD COLUMN prev_hash TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE audit_logs ADD COLUMN entry_hash TEXT NOT NULL DEFAULT ''",
  ];
  for (const stmt of safeAlterColumns) {
    try {
      db.exec(stmt);
    } catch {
      // Column already exists
    }
  }

  seedInitialData();
  removeSandboxGiftsFromTotals();
}

const DEFAULT_LEGAL_PROFILE: LegalProfile = {
  fullRegisteredName: 'Action for Unity, Rights & Advancement Foundation',
  shortName: 'AURA Foundation',
  legalForm: 'Nonprofit Foundation (Bangladesh) — Refer to Certified MOA & Rules & Regulations',
  registrationAuthority: 'Administrative Verification Pending (Enter Exact Registering Authority from Certified Documents)',
  registrationNumber: 'Pending Administrative Entry',
  registrationDate: 'Pending Administrative Entry',
  registeredOffice: 'Dhaka, Bangladesh (Full Certified Registered Address Pending Administrative Entry)',
  operationalArea: 'Bangladesh — Community-Led National Framework',
  ngoabStatus: 'Not Claimed — Pending Formal Registration & Verification',
  taxExemptionStatus: 'Not Claimed — Pending NBR Documentation',
  auditStatus: 'Pending First External Independent Audit Cycle',
  governanceStructure:
    'Governed by the Foundation General Body and Executive Committee in accordance with the Certified Memorandum of Association (MOA) and Rules & Regulations.',
  verificationEmail: 'verification@aurafoundation.org.bd',
  generalPhone: 'Official institutional telephone pending administrative publication',
  lastUpdated: '2026-11-27',
  executiveCommittee: [
    {
      role: 'Chairperson / President',
      name: 'Administrative Record Pending Verification',
      term: 'Per Certified MOA & Rules & Regulations',
      bio: 'Executive Committee member profile awaiting certified publication approval through the Admin Control Panel. Personal NID and private contact records are never published publicly.',
    },
    {
      role: 'General Secretary / Executive Lead',
      name: 'Administrative Record Pending Verification',
      term: 'Per Certified MOA & Rules & Regulations',
      bio: 'Responsible for institutional governance coordination, statutory filings, and transparent organizational reporting.',
    },
    {
      role: 'Treasurer / Finance Oversight',
      name: 'Administrative Record Pending Verification',
      term: 'Per Certified MOA & Rules & Regulations',
      bio: 'Oversees financial accountability, bank reconciliation, approved expenditure controls, and audit readiness.',
    },
  ],
  socialLinks: {
    facebook: 'https://www.facebook.com/aurafoundation.org.bd',
    linkedin: 'https://www.linkedin.com/company/aura-foundation-bd',
    instagram: 'https://www.instagram.com/aurafoundation.bd',
    youtube: 'https://www.youtube.com/@aurafoundationbd',
    whatsapp: 'https://wa.me/?text=Hello%20AURA%20Foundation',
  },
  paymentMethods: [
    {
      id: 'sandbox-gateway',
      label: 'Sandbox Verification Gateway (Testing Mode)',
      status: 'Sandbox Active',
      description:
        'Active for server-side verification testing, receipt generation, and ledger reconciliation before live Bangladesh payment provider activation.',
      enabled: true,
    },
    {
      id: 'bd-payment-gateway',
      label: 'Approved Bangladesh Payment Gateway (SSLCommerz / Bank Cards)',
      status: 'Pending Provider Approval',
      description: 'Will be enabled immediately upon merchant verification and gateway agreement.',
      enabled: false,
    },
    {
      id: 'mfs-authorized',
      label: 'Authorized Mobile Financial Services (bKash / Nagad)',
      status: 'Pending Provider Approval',
      description: 'Subject to institutional merchant account onboarding.',
      enabled: false,
    },
    {
      id: 'bank-transfer',
      label: 'Direct Institutional Bank Transfer',
      status: 'Bank Details Pending',
      description: 'Official foundation bank account details will be published after administrative verification.',
      enabled: false,
    },
    {
      id: 'intl-grant',
      label: 'International Grant / Wire Transfer',
      status: 'Pending Provider Approval',
      description: 'Subject to applicable Bangladesh regulatory approvals and foreign donation compliance.',
      enabled: false,
    },
  ],
  homepageNotice:
    'Honest Reporting Promise: We publish only verified figures and confirmed partners. Any certificate, audit, or registration still in progress is clearly marked as Pending.',
};

const DEFAULT_PROGRAM_POPUP: ProgramPopupConfig = {
  enabled: true,
  badgeEn: 'Active Program',
  badgeBn: 'চলমান কর্মসূচি',
  titleEn: 'Free Workbooks & Learning Circles for Working Families (2026–2027)',
  titleBn: 'শ্রমজীবী পরিবারের শিশুদের জন্য বিনামূল্যে শিক্ষা ও লার্নিং হাব (২০২৬–২০২৭)',
  programPeriod: 'Oct 2026 – Sep 2027 · Gazipur & Dhaka',
  descriptionEn:
    'We provide free Bangla and math workbooks along with safe after-school study circles for children from low-income families.',
  descriptionBn:
    'স্বল্প আয়ের পরিবারের শিশুদের জন্য বিনামূল্যে বাংলা ও গণিতের বই এবং স্কুলের পর নিরাপদ পড়াশোনার সুযোগ তৈরি করছি।',
  imageUrl: '/src/assets/images/hero_community_education_1795800126023.jpg',
  projectId: 'AURA-EDU-2027-001',
  primaryCtaLabelEn: 'See Project Details',
  primaryCtaLabelBn: 'প্রকল্পের বিস্তারিত দেখুন',
  primaryCtaHref: '/projects/AURA-EDU-2027-001',
  secondaryCtaLabelEn: 'Support This Work',
  secondaryCtaLabelBn: 'এই কাজে সহায়তা করুন',
  secondaryCtaHref: '/donate?project=AURA-EDU-2027-001',
  eventEnabled: true,
  defaultSegment: 'event',
  eventBadgeEn: 'New Upcoming Event',
  eventBadgeBn: 'নতুন আসন্ন ইভেন্ট',
  eventTitleEn: 'Community Open Day: Know Your Rights & Education Drive',
  eventTitleBn: 'কমিউনিটি ওপেন ডে: অধিকার সচেতনতা ও শিক্ষা সহায়তা কার্যক্রম',
  eventDate: 'January 24, 2027',
  eventTime: '10:00 AM – 1:00 PM',
  eventVenueEn: 'Gazipur Community Learning Center & Online Briefing',
  eventVenueBn: 'গাজীপুর কমিউনিটি লার্নিং সেন্টার ও অনলাইন সেশন',
  eventSummaryEn:
    'Join local parents, teachers, and legal aid volunteers for free legal rights booklets, school kit distribution planning, and open Q&A.',
  eventSummaryBn:
    'বিনামূল্যে আইনি অধিকার নির্দেশিকা, শিক্ষা উপকরণ পরিকল্পনা এবং সরাসরি প্রশ্নোত্তর সেশনে স্থানীয় অভিভাবক, শিক্ষক ও স্বেচ্ছাসেবকদের সাথে যোগ দিন।',
  eventCtaLabelEn: 'Register to Attend',
  eventCtaLabelBn: 'ইভেন্টে নিবন্ধন করুন',
  eventCtaHref: '/get-involved#forms',
  updatedAt: '2026-12-31',
};

function seedInitialData(): void {
  const existingSettings = db
    .prepare('SELECT key FROM settings WHERE key = ?')
    .get('legal_profile');

  if (!existingSettings) {
    db.prepare('INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'legal_profile',
      JSON.stringify(DEFAULT_LEGAL_PROFILE),
      '2026-11-27T00:00:00.000Z',
    );
  } else {
    const seededSocial = db
      .prepare('SELECT key FROM settings WHERE key = ?')
      .get('social_links_seeded_v1');
    if (!seededSocial) {
      const row = db
        .prepare('SELECT value_json FROM settings WHERE key = ?')
        .get('legal_profile') as { value_json: string } | undefined;
      if (row) {
        try {
          const parsed = JSON.parse(row.value_json) as LegalProfile;
          const sl = parsed.socialLinks || ({} as LegalProfile['socialLinks']);
          const allEmpty = ['facebook', 'linkedin', 'instagram', 'youtube', 'whatsapp'].every(
            (k) => !String((sl as Record<string, string>)[k] || '').trim(),
          );
          if (allEmpty) {
            const next = { ...parsed, socialLinks: { ...DEFAULT_LEGAL_PROFILE.socialLinks } };
            db.prepare('UPDATE settings SET value_json = ? WHERE key = ?').run(
              JSON.stringify(next),
              'legal_profile',
            );
          }
        } catch {
          // ignore invalid json
        }
      }
      db.prepare('INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
        'social_links_seeded_v1',
        JSON.stringify({ seeded: true }),
        new Date().toISOString(),
      );
    }
  }

  const existingPopup = db
    .prepare('SELECT key FROM settings WHERE key = ?')
    .get('program_popup');

  if (!existingPopup) {
    db.prepare('INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'program_popup',
      JSON.stringify(DEFAULT_PROGRAM_POPUP),
      '2026-12-16T00:00:00.000Z',
    );
  }

  const existingRates = db
    .prepare('SELECT key FROM settings WHERE key = ?')
    .get('exchange_rates');

  if (!existingRates) {
    db.prepare('INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'exchange_rates',
      JSON.stringify({
        usdToBdt: 120,
        gbpToBdt: 152,
        rateDate: '2026-12-16',
        sourceNote: 'Admin-set institutional reference rate (Sandbox Verification Mode)',
        internationalGatewayEnabled: false,
        recurringGatewayEnabled: false,
        updatedAt: '2026-12-16',
      } satisfies ExchangeRatesConfig),
      '2026-12-16T00:00:00.000Z',
    );
  }

  const heroCount = (db.prepare('SELECT COUNT(*) as c FROM hero_slides').get() as { c: number }).c;
  if (heroCount === 0) {
    const insertSlide = db.prepare(`
      INSERT INTO hero_slides (
        id, heading_en, heading_bn, description_en, description_bn,
        image_url, image_position, primary_cta_label_en, primary_cta_label_bn, primary_cta_href,
        secondary_cta_label_en, secondary_cta_label_bn, secondary_cta_href,
        text_alignment, overlay_intensity, status, display_order, start_date, end_date, theme
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertSlide.run(
      'slide-01',
      'Together for a Stronger, Fairer and More Inclusive Society.',
      'একটি শক্তিশালী, ন্যায্য এবং অন্তর্ভুক্তিমূলক সমাজের জন্য একসাথে।',
      'Action for Unity, Rights & Advancement Foundation is building transparent, community-led pathways in education, climate resilience, human rights, and healthcare across Bangladesh.',
      'অ্যাকশন ফর ইউনিটি, রাইটস অ্যান্ড অ্যাডভান্সমেন্ট ফাউন্ডেশন বাংলাদেশে শিক্ষা, জলবায়ু সহনশীলতা, মানবাধিকার ও স্বাস্থ্যসেবায় স্বচ্ছ ও কমিউনিটি-নেতৃত্বাধীন উদ্যোগ গড়ে তুলছে।',
      '/src/assets/images/hero_community_education_1795800126023.jpg',
      'center',
      'Explore Our Projects',
      'প্রকল্পসমূহ দেখুন',
      '/projects',
      'Verify AURA Foundation',
      'অরা ফাউন্ডেশন যাচাই করুন',
      '/transparency',
      'left',
      0.62,
      'Published',
      1,
      '2026-01-01',
      '2027-12-31',
      'Community Education & Inclusion',
    );

    insertSlide.run(
      'slide-02',
      'Community-Led Climate Justice and Coastal Resilience.',
      'কমিউনিটি-নেতৃত্বাধীন জলবায়ু ন্যায়বিচার ও উপকূলীয় সহনশীলতা।',
      'Working alongside riverine and coastal communities to assess local climate risks, restore native ecosystems, and build disaster preparedness from the ground up.',
      'নদী তীরবর্তী ও উপকূলীয় জনগোষ্ঠীর সাথে স্থানীয় জলবায়ু ঝুঁকি নিরূপণ, দেশীয় বৃক্ষরোপণ এবং দুর্যোগ প্রস্তুতি জোরদারে কাজ করছি।',
      '/src/assets/images/hero_climate_resilience_1795800126185.jpg',
      'center',
      'View Climate Framework',
      'জলবায়ু কর্মসূচি দেখুন',
      '/projects/AURA-CLM-2027-002',
      'Become a Partner',
      'অংশীদার হোন',
      '/get-involved',
      'left',
      0.58,
      'Published',
      2,
      '2026-01-01',
      '2027-12-31',
      'Environment & Climate Justice',
    );

    insertSlide.run(
      'slide-03',
      'Accessible Healthcare and Dignity for Underserved Families.',
      'সুবিধাবঞ্চিত পরিবারের জন্য সহজলভ্য স্বাস্থ্যসেবা ও মর্যাদা।',
      'Every community health initiative is tracked with a public Project ID, milestone verification, and transparent financial reporting from needs assessment to evaluation.',
      'প্রতিটি কমিউনিটি স্বাস্থ্য উদ্যোগ পাবলিক প্রজেক্ট আইডি, মাইলফলক যাচাইকরণ এবং স্বচ্ছ আর্থিক প্রতিবেদনের মাধ্যমে পরিচালিত হয়।',
      '/src/assets/images/hero_health_clinic_1795800158836.jpg',
      'center',
      'Support Active Campaigns',
      'চলমান ক্যাম্পেইনে সহায়তা করুন',
      '/donate',
      'Financial Transparency',
      'আর্থিক স্বচ্ছতা দেখুন',
      '/transparency',
      'left',
      0.58,
      'Published',
      3,
      '2026-01-01',
      '2027-12-31',
      'Healthcare & Community Wellbeing',
    );
  }

  const projectCount = (db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }).c;
  if (projectCount === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (
        project_id, title_en, title_bn, program_area, status, featured, location, district,
        start_date, end_date, short_description_en, short_description_bn, problem_statement,
        objectives_json, target_beneficiaries, project_manager, implementing_partners,
        funding_sources, approved_budget_bdt, funding_received_bdt, funding_committed_bdt,
        funding_transferred_bdt, expenditure_bdt, activities_json, evaluation_results,
        image_url, last_updated, accepts_donations
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertProject.run(
      'AURA-EDU-2027-001',
      'Foundational Literacy & Community Learning Hubs',
      'মৌলিক সাক্ষরতা ও কমিউনিটি লার্নিং হাব উদ্যোগ',
      'Education, Literacy & Knowledge',
      'Fundraising',
      1,
      'Gazipur & Peri-Urban Dhaka',
      'Gazipur',
      '2026-10-01',
      '2027-09-30',
      'Establishing community-led after-school literacy circles, learning materials access, and parent engagement sessions for children from low-income working families.',
      'স্বল্প আয়ের শ্রমজীবী পরিবারের শিশুদের জন্য কমিউনিটি-নেতৃত্বাধীন সাক্ষরতা চক্র, শিক্ষা উপকরণ সহায়তা এবং অভিভাবক সম্পৃক্ততা কার্যক্রম।',
      'Children of informal-sector workers in peri-urban areas frequently face foundational reading and numeracy gaps due to overcrowded classrooms and lack of home study support.',
      JSON.stringify([
        'Complete community needs assessment with local parents and educators',
        'Establish 2 accessible community learning circles with vetted volunteer facilitators',
        'Provide Bangla and foundational numeracy workbooks without cost to enrolled learners',
        'Publish quarterly attendance and learning progression summaries without exposing student PII',
      ]),
      'Primary-age children (ages 6–12) from low-income and informal-sector households (Target cohort sizing finalized post-baseline).',
      'Program Management Desk (Designated Officer Pending Assignment)',
      'Local Community Committees (Formal MOUs Pending Execution)',
      'Public Community Fundraising & Institutional Grant Applications (In Progress)',
      450000,
      0,
      0,
      0,
      0,
      JSON.stringify([
        { id: 'act-1', title: 'Community needs consultation & household mapping design', completed: true, targetDate: '2026-10-20' },
        { id: 'act-2', title: 'Curriculum & foundational literacy toolkit review', completed: true, targetDate: '2026-11-15' },
        { id: 'act-3', title: 'Volunteer facilitator safeguarding orientation & onboarding', completed: false, targetDate: '2027-01-10' },
        { id: 'act-4', title: 'Procurement of Bangla & numeracy workbooks via transparent bidding', completed: false, targetDate: '2027-02-01' },
        { id: 'act-5', title: 'Six-month community learning circle delivery cycle', completed: false, targetDate: '2027-08-15' },
        { id: 'act-6', title: 'Independent learning outcome review & public report publication', completed: false, targetDate: '2027-09-30' },
      ]),
      'Baseline assessment phase underway. Verified outcome evaluations will be published upon completion of the six-month learning cycle.',
      '/src/assets/images/hero_community_education_1795800126023.jpg',
      '2026-11-25',
      1,
    );

    insertProject.run(
      'AURA-CLM-2027-002',
      'Riverbank Native Sapling & Climate Preparedness Action',
      'নদী তীরবর্তী দেশীয় বৃক্ষরোপণ ও জলবায়ু প্রস্তুতি কার্যক্রম',
      'Environment & Climate Justice',
      'Planned',
      1,
      'Shyamnagar & Riverine Clusters',
      'Satkhira',
      '2026-11-01',
      '2027-11-30',
      'Co-designing salinity-tolerant native sapling corridors and household flood-preparedness checklists with coastal and riverine residents.',
      'উপকূলীয় ও নদী তীরবর্তী বাসিন্দাদের সাথে লবণাক্ততা-সহনশীল দেশীয় চারা রোপণ এবং পারিবারিক দুর্যোগ প্রস্তুতি কার্যক্রম।',
      'Erosion, erratic monsoon surges, and salinity intrusion threaten rural livelihoods and community infrastructure across southwestern coastal unions.',
      JSON.stringify([
        'Map erosion-prone embankment segments with local community elders and youth volunteers',
        'Source native climate-resilient saplings from local nurseries',
        'Conduct community disaster preparedness orientation workshops',
        'Track sapling survival rates transparently at 6-month and 12-month intervals',
      ]),
      'Coastal and riverine households exposed to riverbank erosion and seasonal cyclones.',
      'Environment & Resilience Focal Desk (Pending Officer Publication)',
      'Local Union Youth Volunteer Networks (Pending Formal Authorization)',
      'Institutional Climate Grant Preparation & Community Contributions',
      620000,
      0,
      0,
      0,
      0,
      JSON.stringify([
        { id: 'clm-1', title: 'Initial site scoping and local ecological suitability checklist', completed: true, targetDate: '2026-11-18' },
        { id: 'clm-2', title: 'Community stewardship committee formation', completed: false, targetDate: '2027-01-20' },
        { id: 'clm-3', title: 'Native nursery sourcing & transparent cost disclosure', completed: false, targetDate: '2027-03-15' },
        { id: 'clm-4', title: 'Pre-monsoon community planting & preparedness drills', completed: false, targetDate: '2027-06-01' },
        { id: 'clm-5', title: 'Post-monsoon survival audit & environmental report', completed: false, targetDate: '2027-11-20' },
      ]),
      'Project in scoping and partnership mobilization stage. No planting outcomes claimed prior to verified field implementation.',
      '/src/assets/images/hero_climate_resilience_1795800126185.jpg',
      '2026-11-24',
      1,
    );

    insertProject.run(
      'AURA-HUM-2027-003',
      'Primary Health Awareness & Maternal Wellbeing Camps',
      'প্রাথমিক স্বাস্থ্য সচেতনতা ও মাতৃকল্যাণ ক্যাম্প',
      'Healthcare & Community Wellbeing',
      'Fundraising',
      1,
      'Rural Upazila Clusters, Mymensingh',
      'Mymensingh',
      '2026-10-15',
      '2027-08-31',
      'Organizing preventive health consultations, maternal nutrition guidance, and referral awareness in partnership with licensed volunteer physicians.',
      'নিবন্ধিত স্বেচ্ছাসেবী চিকিৎসকদের সহায়তায় প্রতিরোধমূলক স্বাস্থ্য পরামর্শ, মাতৃপুষ্টি সচেতনতা এবং রেফারেল দিকনির্দেশনা।',
      'Preventable maternal, child, and chronic health complications remain high in underserved rural pockets where preventive screening and clear referral guidance are limited.',
      JSON.stringify([
        'Partner with licensed Bangladeshi physicians for structured preventive outreach sessions',
        'Provide Bangla maternal nutrition and hygiene educational materials',
        'Establish clear referral pathways to Upazila Health Complexes',
        'Maintain strict patient privacy with zero identifiable beneficiary records published',
      ]),
      'Expectant mothers, elderly residents, and underserved rural families.',
      'Community Health Program Lead (Pending Formal Appointment)',
      'Licensed Volunteer Physicians Network (Onboarding In Progress)',
      'Direct Community Fundraising (Sandbox Verification Active)',
      540000,
      0,
      0,
      0,
      0,
      JSON.stringify([
        { id: 'hlth-1', title: 'Clinical safety & beneficiary privacy protocol drafted', completed: true, targetDate: '2026-10-28' },
        { id: 'hlth-2', title: 'Upazila referral directory compiled for community volunteers', completed: true, targetDate: '2026-11-12' },
        { id: 'hlth-3', title: 'Volunteer physician roster confirmation', completed: false, targetDate: '2027-01-15' },
        { id: 'hlth-4', title: 'Pilot preventive health awareness courtyard sessions', completed: false, targetDate: '2027-04-30' },
        { id: 'hlth-5', title: 'Post-camp service audit & lessons learned report', completed: false, targetDate: '2027-08-25' },
      ]),
      'Preparatory clinical safety and referral protocols completed. Outreach utilization figures will be reported strictly after field sessions occur.',
      '/src/assets/images/hero_health_clinic_1795800158836.jpg',
      '2026-11-26',
      1,
    );

    insertProject.run(
      'AURA-YTH-2027-004',
      'Youth Digital Literacy & Women Cooperative Livelihoods',
      'যুব ডিজিটাল দক্ষতা ও নারী সমবায় জীবিকা উন্নয়ন',
      'Youth Empowerment & Digital Innovation',
      'Planned',
      1,
      'Dhaka & Tangail',
      'Tangail',
      '2027-01-01',
      '2027-12-15',
      'Equipping youth with practical digital productivity skills while supporting women artisan cooperatives with fair-market bookkeeping and ethical supply linkage.',
      'যুবকদের ব্যবহারিক ডিজিটাল দক্ষতা প্রশিক্ষণ এবং নারী কারুশিল্পীদের ন্যায্য বাজার সংযোগ ও হিসাবরক্ষণ সহায়তা।',
      'First-generation youth and rural women artisans often lack digital fluency, transparent pricing literacy, and fair-work rights awareness required for resilient livelihoods.',
      JSON.stringify([
        'Design practical Bangla-English digital productivity and online safety curriculum',
        'Deliver cooperative bookkeeping and fair-pricing workshops for women artisans',
        'Integrate workers rights and workplace dignity modules across all cohorts',
        'Measure verified skill completion and income stability indicators transparently',
      ]),
      'Unemployed youth (ages 18–26) and rural women artisan cooperative members.',
      'Youth & Livelihoods Coordinator (Pending Assignment)',
      'Technical Mentors & Cooperative Representatives (Scoping Phase)',
      'CSR & Institutional Partnership Proposals',
      380000,
      0,
      0,
      0,
      0,
      JSON.stringify([
        { id: 'yth-1', title: 'Training syllabus & digital safety module specification', completed: true, targetDate: '2026-11-20' },
        { id: 'yth-2', title: 'Training equipment procurement framework & vendor vetting', completed: false, targetDate: '2027-02-15' },
        { id: 'yth-3', title: 'Cohort 1 digital literacy & cooperative bookkeeping workshops', completed: false, targetDate: '2027-07-30' },
        { id: 'yth-4', title: 'Six-month post-training outcome verification', completed: false, targetDate: '2027-12-10' },
      ]),
      'In planning and institutional partnership review stage.',
      '/src/assets/images/project_youth_digital_1795800128102.jpg',
      '2026-11-25',
      1,
    );
  }

  const updateCount = (db.prepare('SELECT COUNT(*) as c FROM project_updates').get() as { c: number }).c;
  if (updateCount === 0) {
    const insertUpdate = db.prepare(`
      INSERT INTO project_updates (
        id, project_id, published_at, title, what_happened, where_happened,
        who_participated, objective, achieved, evidence, next_steps, author_name, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertUpdate.run(
      'upd-001',
      'AURA-EDU-2027-001',
      '2026-11-18',
      'Foundational Literacy Needs Consultation & Curriculum Review Completed',
      'Conducted structured preparatory consultations and finalized the foundational Bangla reading and numeracy workbook syllabus for the upcoming pilot circles.',
      'Gazipur peri-urban planning cluster & Dhaka coordination desk',
      'AURA Foundation program volunteers, local educators, and community parent representatives (no identifiable minor data recorded).',
      'Ensure learning circle design reflects genuine household schedules, language needs, and safe child-friendly standards before fundraising disbursement.',
      'Completed the community consultation framework and approved the non-commercial syllabus outline (Milestone 2 of 6).',
      'Consultation summary log archived internally; public project scope and milestone tracker published under Project ID AURA-EDU-2027-001.',
      'Complete volunteer safeguarding orientation and transparent workbook vendor quotations prior to opening student enrollment.',
      'Program Coordination Desk',
      '/src/assets/images/hero_community_education_1795800126023.jpg',
    );

    insertUpdate.run(
      'upd-002',
      'AURA-HUM-2027-003',
      '2026-11-20',
      'Referral Directory & Clinical Privacy Protocol Drafted for Maternal Outreach',
      'Compiled a verified contact and service directory of public Upazila Health Complexes and finalized our non-identifiable patient intake checklist.',
      'Mymensingh rural planning clusters',
      'Community health volunteers and advising medical professionals.',
      'Guarantee that preventive outreach sessions seamlessly connect families to public healthcare facilities while strictly protecting medical confidentiality.',
      'Completed Milestone 2 of 5: referral pathway map and strict zero-PII public reporting guidelines.',
      'Protocol review notes logged under internal governance register; public indicator definitions published on the Impact Dashboard.',
      'Confirm volunteer physician schedule and mobilize pilot logistics budget through verified fundraising channels.',
      'Community Wellbeing Desk',
      '/src/assets/images/hero_health_clinic_1795800158836.jpg',
    );

    insertUpdate.run(
      'upd-003',
      'AURA-CLM-2027-002',
      '2026-11-22',
      'Ecological Suitability Checklist Prepared for Coastal Riverbank Planting',
      'Documented native salinity-tolerant tree species criteria and community maintenance responsibilities for pre-monsoon planting preparation.',
      'Satkhira coastal scoping zone',
      'Environmental volunteers and local community focal residents.',
      'Avoid short-lived symbolic tree planting by ensuring species match local soil salinity and have clear community stewardship plans.',
      'Completed Milestone 1 of 5 (Initial ecological suitability and risk checklist).',
      'Checklist submitted to internal review queue and linked to Project ID AURA-CLM-2027-002.',
      'Form local stewardship committees and publish transparent nursery cost estimates before procurement.',
      'Climate & Environment Desk',
      '/src/assets/images/hero_climate_resilience_1795800126185.jpg',
    );
  }

  const campaignCount = (db.prepare('SELECT COUNT(*) as c FROM campaigns').get() as { c: number }).c;
  if (campaignCount === 0) {
    db.prepare(`
      INSERT INTO campaigns (
        id, title_en, title_bn, project_id, objective_en, objective_bn,
        funding_target_bdt, funds_received_bdt, funds_allocated_bdt, funds_utilized_bdt,
        deadline, is_priority, status, last_financial_update
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'camp-edu-2027',
      'Community Literacy & Learning Materials Launch Campaign',
      'কমিউনিটি সাক্ষরতা ও শিক্ষা উপকরণ সহায়তা ক্যাম্পেইন',
      'AURA-EDU-2027-001',
      'Mobilize transparent seed funding to supply free Bangla literacy workbooks, safe classroom seating, and trained volunteer facilitation for our inaugural community learning circles.',
      'আমাদের প্রথম কমিউনিটি লার্নিং সার্কেলের জন্য বিনামূল্যে বাংলা সাক্ষরতা ওয়ার্কবুক, নিরাপদ শিক্ষার পরিবেশ এবং স্বেচ্ছাসেবী প্রশিক্ষণের জন্য স্বচ্ছ তহবিল সংগ্রহ।',
      450000,
      0,
      0,
      0,
      '2027-06-30',
      1,
      'Published',
      '2026-11-27',
    );
  }

  const indCount = (db.prepare('SELECT COUNT(*) as c FROM impact_indicators').get() as { c: number }).c;
  if (indCount === 0) {
    const insertInd = db.prepare(`
      INSERT INTO impact_indicators (
        id, program_area, project_id, district, reporting_year, beneficiary_group,
        indicator_type, title, definition, unit, baseline, target, actual_result,
        reporting_period, data_source, verification_method, verification_status,
        responsible_officer, last_updated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertInd.run(
      'ind-01',
      'Education, Literacy & Knowledge',
      'AURA-EDU-2027-001',
      'Gazipur',
      '2027',
      'Primary-age children (6–12)',
      'Output',
      'Learning workbooks distributed without cost',
      'Total verified count of foundational Bangla and numeracy workbook sets delivered to enrolled community circle learners.',
      'Workbook sets',
      '0',
      '300 sets',
      'Reporting in progress',
      'FY 2026–2027',
      'Project Distribution Register (Anonymized)',
      'Signed community handover tally & procurement invoice match',
      'Reporting in progress',
      'Program Monitoring Focal',
      '2026-11-27',
    );

    insertInd.run(
      'ind-02',
      'Education, Literacy & Knowledge',
      'AURA-EDU-2027-001',
      'Gazipur',
      '2027',
      'Primary-age children (6–12)',
      'Outcome',
      'Learners demonstrating measurable reading fluency gain',
      'Percentage of enrolled learners completing >=75% sessions who improve by at least one foundational reading tier between baseline and endline.',
      '% of cohort',
      'Baseline pending',
      '75% of cohort',
      'Reporting in progress',
      'FY 2026–2027',
      'Anonymized Pre/Post Reading Assessment',
      'Independent facilitator verification rubric',
      'Baseline pending',
      'Program Monitoring Focal',
      '2026-11-27',
    );

    insertInd.run(
      'ind-03',
      'Environment & Climate Justice',
      'AURA-CLM-2027-002',
      'Satkhira',
      '2027',
      'Coastal riverine households',
      'Output',
      'Native salinity-tolerant saplings planted with community stewardship',
      'Number of native saplings planted along identified riverbank segments with assigned local caretaker groups.',
      'Saplings',
      '0',
      '2,500 saplings',
      'Reporting in progress',
      'FY 2026–2027',
      'GPS-tagged Site Register & Nursery Receipts',
      'Field photo log & local committee sign-off',
      'Reporting in progress',
      'Climate Resilience Desk',
      '2026-11-27',
    );

    insertInd.run(
      'ind-04',
      'Environment & Climate Justice',
      'AURA-CLM-2027-002',
      'Satkhira',
      '2027',
      'Coastal riverine households',
      'Outcome',
      '12-month post-monsoon sapling survival rate',
      'Proportion of planted native saplings verified as healthy and established 12 months post-planting.',
      '% survival',
      'Baseline pending',
      '70% survival',
      'Reporting in progress',
      'FY 2026–2027',
      'Post-Monsoon Field Audit Count',
      'Community joint verification walk',
      'Baseline pending',
      'Climate Resilience Desk',
      '2026-11-27',
    );

    insertInd.run(
      'ind-05',
      'Healthcare & Community Wellbeing',
      'AURA-HUM-2027-003',
      'Mymensingh',
      '2027',
      'Mothers & rural elderly residents',
      'Output',
      'Preventive health outreach consultations conducted',
      'Total non-identifiable consultation tally delivered by licensed volunteer doctors during scheduled community courtyard sessions.',
      'Consultations',
      '0',
      '500 consultations',
      'Reporting in progress',
      'FY 2026–2027',
      'Session Tally Sheet (Zero PII)',
      'Attending physician sign-off',
      'Reporting in progress',
      'Community Health Desk',
      '2026-11-27',
    );

    insertInd.run(
      'ind-06',
      'Youth Empowerment & Digital Innovation',
      'AURA-YTH-2027-004',
      'Tangail',
      '2027',
      'Youth & women cooperative artisans',
      'Outcome',
      'Participants applying bookkeeping & digital workflow tools after 6 months',
      'Proportion of cooperative and youth graduates independently maintaining digital records or enterprise accounts 6 months post-training.',
      '% of graduates',
      'Baseline pending',
      '65% of graduates',
      'Reporting in progress',
      'FY 2026–2027',
      'Follow-up Verification Survey (Anonymized)',
      'Structured skills rubric review',
      'Baseline pending',
      'Youth & Livelihoods Desk',
      '2026-11-27',
    );
  }

  const docCount = (db.prepare('SELECT COUNT(*) as c FROM documents').get() as { c: number }).c;
  if (docCount === 0) {
    const insertDoc = db.prepare(`
      INSERT INTO documents (
        id, title, category, publication_date, reporting_period, version,
        file_size, language, status, summary, file_name, confidential, project_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertDoc.run(
      'doc-org-profile',
      'AURA Foundation Institutional Profile & 3-Year Strategic Framework',
      'Organizational Profile',
      '2026-11-27',
      '2026–2029',
      'v1.0',
      'Web Brief / Printable PDF',
      'Bilingual',
      'Published',
      'Overview of Action for Unity, Rights & Advancement Foundation, certified MOA objectives, governance framework, eight program areas, M&E principles, and transparent three-year institutional growth roadmap.',
      'AURA-Foundation-Institutional-Profile-2026-v1.pdf',
      0,
      null,
    );

    insertDoc.run(
      'doc-moa-summary',
      'Public Summary of Registered Objectives & Governance Principles (MOA Reference)',
      'Registration Documents',
      '2026-11-27',
      'Foundational',
      'v1.0',
      'Web Summary',
      'English',
      'Published',
      'Public reference of the 12 thematic objectives from AURA Foundation’s Memorandum of Association. Scanned certificates containing personal NIDs, home addresses, or private signatures are redacted prior to public posting.',
      'AURA-MOA-Public-Objectives-Summary-v1.pdf',
      0,
      null,
    );

    insertDoc.run(
      'doc-fin-policy',
      'Fund Allocation, Restricted Grants & Financial Transparency Charter',
      'Financial Reports',
      '2026-11-27',
      'FY 2026–2027',
      'v1.0',
      'Web Charter',
      'English',
      'Published',
      'Defines how AURA Foundation distinguishes funds received, committed, transferred, spent, and remaining; clarifies restricted project donations vs. general foundation funds; and sets external audit publication standards.',
      'AURA-Financial-Transparency-Charter-2026.pdf',
      0,
      null,
    );

    insertDoc.run(
      'doc-activity-2026',
      'Inaugural Institutional Setup & Community Scoping Activity Brief',
      'Activity Reports',
      '2026-11-25',
      'Q4 2026',
      'v1.0',
      'Web Report',
      'Bilingual',
      'Published',
      'Documents AURA Foundation’s Year 1 digital credibility milestone, initial community scoping consultations in Gazipur, Satkhira, and Mymensingh, and project verification architecture.',
      'AURA-Activity-Brief-Q4-2026.pdf',
      0,
      'AURA-EDU-2027-001',
    );

    insertDoc.run(
      'doc-annual-placeholder',
      'Inaugural Annual Report (Scheduled Following First Full Operating Cycle)',
      'Annual Reports',
      '2026-11-27',
      'FY 2026–2027 (Upcoming)',
      'Scheduled',
      'Pending Publication',
      'Bilingual',
      'Published',
      'AURA Foundation does not publish fabricated annual figures. Our inaugural Annual Report and audited financial statement will be published here upon completion of the first full reporting year.',
      'AURA-Annual-Report-FY2026-27-Scheduled.pdf',
      0,
      null,
    );

    insertDoc.run(
      'doc-proposal-edu',
      'Project Concept Note: Foundational Literacy & Community Learning Hubs (AURA-EDU-2027-001)',
      'Project Proposals',
      '2026-11-20',
      '2026–2027',
      'v1.1',
      'Web Concept Brief',
      'English',
      'Published',
      'Detailed problem statement, community needs methodology, budget framework (BDT 450,000), safeguarding standards, and output/outcome indicators for institutional donors and CSR reviewers.',
      'AURA-Proposal-AURA-EDU-2027-001-v1.1.pdf',
      0,
      'AURA-EDU-2027-001',
    );
  }

  const policyCount = (db.prepare('SELECT COUNT(*) as c FROM policies').get() as { c: number }).c;
  if (policyCount === 0) {
    const insertPolicy = db.prepare(`
      INSERT INTO policies (id, title, category, approval_status, version, last_updated, summary)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const initialPolicies: PolicyItem[] = [
      {
        id: 'pol-child-safeguarding',
        title: 'Child Safeguarding Policy',
        category: 'Safeguarding',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Zero-tolerance standards for child protection, safe recruitment, photography consent, and mandatory reporting across all community and educational activities.',
      },
      {
        id: 'pol-psea',
        title: 'Protection from Sexual Exploitation and Abuse (PSEA)',
        category: 'Safeguarding',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Survivor-centered standards prohibiting sexual exploitation, abuse, or harassment by staff, volunteers, governance members, or partners.',
      },
      {
        id: 'pol-anti-fraud',
        title: 'Anti-Fraud, Anti-Bribery & Anti-Corruption Policy',
        category: 'Financial Integrity',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Preventive financial controls, dual-approval expenditure verification, transparent procurement rules, and zero tolerance for misappropriation.',
      },
      {
        id: 'pol-conflict-interest',
        title: 'Conflict of Interest Policy',
        category: 'Governance',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Annual disclosure requirements for Executive Committee members, leadership, and procurement reviewers to guarantee impartial institutional decisions.',
      },
      {
        id: 'pol-whistleblowing',
        title: 'Whistleblowing & Non-Retaliation Policy',
        category: 'Accountability',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Protects staff, volunteers, beneficiaries, and external partners who report suspected misconduct or financial irregularities in good faith.',
      },
      {
        id: 'pol-data-protection',
        title: 'Data Protection, Privacy & Beneficiary Confidentiality Policy',
        category: 'Privacy & Security',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Data minimization, donor privacy, consent management, and strict prohibition on publishing identifiable beneficiary or personal identity records.',
      },
      {
        id: 'pol-gender-equality',
        title: 'Gender Equality & Social Inclusion Policy',
        category: 'Rights & Inclusion',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Ensures equitable representation, dignity, and accessibility for women, marginalized groups, workers, and persons with disabilities.',
      },
      {
        id: 'pol-code-conduct',
        title: 'Institutional Code of Conduct',
        category: 'Ethics',
        approvalStatus: 'Pending Internal Board Approval',
        version: 'Draft v0.9',
        lastUpdated: '2026-11-27',
        summary: 'Ethical expectations governing all AURA Foundation leadership, employees, volunteers, interns, and field collaborators.',
      },
    ];

    for (const p of initialPolicies) {
      insertPolicy.run(p.id, p.title, p.category, p.approvalStatus, p.version, p.lastUpdated, p.summary);
    }
  }

  const newsCount = (db.prepare('SELECT COUNT(*) as c FROM news_items').get() as { c: number }).c;
  if (newsCount === 0) {
    const insertNews = db.prepare(`
      INSERT INTO news_items (
        id, slug, content_type, title_en, title_bn, summary_en, summary_bn,
        body_en, body_bn, location, publication_date, author, related_project_id,
        image_url, seo_title, seo_description, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertNews.run(
      'news-01',
      'launching-aura-public-transparency-and-project-verification-headquarters',
      'News',
      'Launching AURA Foundation’s Public Transparency & Project Verification Headquarters',
      'অরা ফাউন্ডেশনের পাবলিক স্বচ্ছতা ও প্রকল্প যাচাইকরণ ডিজিটাল প্ল্যাটফর্মের সূচনা',
      'AURA Foundation introduces its bilingual digital headquarters featuring unique QR-verifiable Project IDs, honest financial reporting standards, and a confidential safeguarding channel.',
      'অরা ফাউন্ডেশন কিউআর-যাচাইযোগ্য প্রজেক্ট আইডি, স্বচ্ছ আর্থিক প্রতিবেদন কাঠামো এবং গোপনীয় সেফগার্ডিং চ্যানেলসহ দ্বিভাষিক ডিজিটাল প্ল্যাটফর্ম চালু করেছে।',
      'Action for Unity, Rights & Advancement Foundation (AURA Foundation) has launched its digital headquarters built around three core institutional pillars: Action, Transparency, and Advancement.\n\nRather than presenting inflated claims or unverified metrics, the platform is designed to grow honestly alongside our real-world field operations. Every project is assigned a unique public identifier (such as AURA-EDU-2027-001) paired with a scannable QR verification record, milestone-based progress tracking, and a financial ledger that clearly separates funds received, committed, transferred, spent, and remaining.\n\nOver Year 1, AURA Foundation is focused on strengthening digital credibility, finalizing internal safeguarding and governance policies for formal board approval, and collaborating with local communities across education, climate resilience, healthcare awareness, and youth livelihoods.',
      'অ্যাকশন ফর ইউনিটি, রাইটস অ্যান্ড অ্যাডভান্সমেন্ট ফাউন্ডেশন (অরা ফাউন্ডেশন) কর্ম, স্বচ্ছতা এবং অগ্রগতি—এই তিনটি প্রাতিষ্ঠানিক স্তম্ভের ওপর ভিত্তি করে তার ডিজিটাল সদর দপ্তর চালু করেছে।\n\nকোনো অতিরঞ্জিত তথ্য বা অযাচাইকৃত পরিসংখ্যান প্রকাশ না করে, বাস্তব মাঠপর্যায়ের কার্যক্রমের সাথে সামঞ্জস্য রেখে স্বচ্ছভাবে এগিয়ে যাওয়াই আমাদের মূল লক্ষ্য। প্রতিটি প্রকল্পে রয়েছে স্বতন্ত্র প্রজেক্ট আইডি, কিউআর যাচাইকরণ ব্যবস্থা এবং স্বচ্ছ আর্থিক হিসাব।',
      'Dhaka, Bangladesh',
      '2026-11-27',
      'AURA Communications Desk',
      'AURA-EDU-2027-001',
      '/src/assets/images/hero_community_education_1795800126023.jpg',
      'AURA Foundation Launches Public Transparency & Project Verification Platform',
      'Learn how AURA Foundation is building public project verification, bilingual accountability, and financial transparency in Bangladesh.',
      'Published',
    );

    insertNews.run(
      'news-02',
      'community-scoping-coastal-resilience-satkhira',
      'Field Update',
      'Field Scoping: Listening to Riverine Households on Native Climate Resilience',
      'মাঠপর্যায়ের সমীক্ষা: নদী তীরবর্তী পরিবারের সাথে জলবায়ু সহনশীলতা আলোচনা',
      'Volunteer coordinators met with coastal residents to map salinity challenges and design a community-stewarded native sapling corridor under AURA-CLM-2027-002.',
      'উপকূলীয় বাসিন্দাদের সাথে লবণাক্ততা সমস্যা চিহ্নিতকরণ এবং কমিউনিটি-পরিচালিত দেশীয় চারা রোপণ পরিকল্পনায় অংশগ্রহণমূলক আলোচনা।',
      'Before planting a single sapling, sustainable environmental action begins with listening. Under Project ID AURA-CLM-2027-002, AURA Foundation’s environmental scoping volunteers consulted with local riverine households to identify which native species endure tidal salinity and how community caretaker groups can protect young saplings through the monsoon.\n\nAll scoping notes and cost frameworks are being prepared for transparent publication prior to procurement and pre-monsoon implementation.',
      'টেকসই পরিবেশগত উদ্যোগ শুরু হয় স্থানীয় মানুষের অভিজ্ঞতা শোনার মধ্য দিয়ে। AURA-CLM-2027-002 প্রকল্পের আওতায় উপকূলীয় পরিবারের সাথে আলোচনা করে লবণাক্ততা-সহনশীল দেশীয় গাছের তালিকা ও পরিচর্যা পরিকল্পনা তৈরি করা হচ্ছে।',
      'Satkhira, Bangladesh',
      '2026-11-22',
      'Climate & Environment Desk',
      'AURA-CLM-2027-002',
      '/src/assets/images/hero_climate_resilience_1795800126185.jpg',
      'Coastal Resilience Community Scoping in Satkhira | AURA Foundation',
      'How community consultations are shaping AURA Foundation’s riverbank native sapling and disaster preparedness project in Satkhira.',
      'Published',
    );

    insertNews.run(
      'news-03',
      'women-artisan-cooperatives-and-youth-digital-inclusion',
      'Project Story',
      'Co-Designing Fair Livelihoods with Women Artisans and First-Generation Youth',
      'নারী কারুশিল্পী ও তরুণদের সাথে ন্যায্য জীবিকা ও ডিজিটাল অন্তর্ভুক্তির পরিকল্পনা',
      'How AURA-YTH-2027-004 pairs practical digital skills for youth with transparent cooperative bookkeeping for rural women artisans.',
      'AURA-YTH-2027-004 প্রকল্পে তরুণদের ব্যবহারিক ডিজিটাল দক্ষতা ও গ্রামীণ নারী সমবায়ের ন্যায্য হিসাবরক্ষণ কীভাবে একসাথে যুক্ত হচ্ছে।',
      'Economic dignity requires both practical capability and fair market structures. In designing AURA-YTH-2027-004, AURA Foundation is integrating hands-on digital productivity modules for young adults alongside cooperative financial literacy and fair-pricing workshops for rural women handloom artisans.\n\nInterested technical mentors, CSR teams, and institutional partners can review the concept framework and express collaboration interest through our Get Involved portal.',
      'অর্থনৈতিক মর্যাদার জন্য দক্ষতা ও ন্যায্য বাজার কাঠামো উভয়ই জরুরি। AURA-YTH-2027-004 প্রকল্পের মাধ্যমে তরুণদের ডিজিটাল দক্ষতা এবং গ্রামীণ নারী কারুশিল্পীদের সমবায় ব্যবস্থাপনায় সহায়তা করার পরিকল্পনা নেওয়া হয়েছে।',
      'Tangail & Dhaka, Bangladesh',
      '2026-11-20',
      'Youth & Livelihoods Desk',
      'AURA-YTH-2027-004',
      '/src/assets/images/project_livelihoods_craft_1795800124521.jpg',
      'Women Artisan Cooperatives & Youth Digital Inclusion | AURA Foundation',
      'Exploring AURA Foundation’s inclusive economic empowerment and youth digital literacy framework in Dhaka and Tangail.',
      'Published',
    );
  }

  const fundingCount = (db.prepare('SELECT COUNT(*) as c FROM funding_opportunities').get() as { c: number }).c;
  if (fundingCount === 0) {
    db.prepare(`
      INSERT INTO funding_opportunities (
        id, title, donor_type, organization, deadline, stage, focal_officer, notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'fund-01',
      'Community Education & Literacy Small Grant Preparation',
      'Institutional Grant',
      'Domestic Philanthropic & CSR Education Funders (Prospecting)',
      '2027-03-31',
      'Eligibility Check',
      'Partnerships & Grants Desk',
      'Verify final registration certificate upload and board-approved safeguarding policies prior to submission.',
      '2026-11-27',
    );
    db.prepare(`
      INSERT INTO funding_opportunities (
        id, title, donor_type, organization, deadline, stage, focal_officer, notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'fund-02',
      'Local Climate Adaptation & Youth Resilience Technical Collaboration',
      'Research Collaboration',
      'University & Climate Research Institutes in Bangladesh',
      '2027-05-15',
      'Identified',
      'Climate & Environment Desk',
      'Explore joint baseline methodology and survival-rate monitoring partnership for AURA-CLM-2027-002.',
      '2026-11-27',
    );
  }

  // Unit costs seeded ONLY for AURA-EDU-2027-001 so projects with 0 unit costs hide the section truthfully
  const unitCostCount = (db.prepare('SELECT COUNT(*) as c FROM project_unit_costs').get() as { c: number }).c;
  if (unitCostCount === 0) {
    const insertUc = db.prepare(`
      INSERT INTO project_unit_costs (
        id, project_id, budget_line_label, unit_amount_bdt, outcome_en, outcome_bn, active, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertUc.run(
      'uc-edu-workbook',
      'AURA-EDU-2027-001',
      'Budget Line 2.1 — Foundational Workbooks',
      500,
      "one child's Bangla & numeracy workbooks for a term",
      'একজন শিশুর এক টার্মের বাংলা ও গণিত ওয়ার্কবুক সহায়তা',
      1,
      '2026-12-16',
    );
    insertUc.run(
      'uc-edu-circle-kit',
      'AURA-EDU-2027-001',
      'Budget Line 2.3 — Community Learning Mat & Chalk Pack',
      1500,
      'classroom floor mat, slate, and facilitator supplies for a learning circle',
      'একটি লার্নিং সার্কেলের মাদুর, স্লেট ও শিক্ষণ উপকরণ প্যাকেজ',
      1,
      '2026-12-16',
    );
  }

  const diaryCount = (db.prepare('SELECT COUNT(*) as c FROM field_diaries').get() as { c: number }).c;
  if (diaryCount === 0) {
    const insertDiary = db.prepare(`
      INSERT INTO field_diaries (
        id, project_id, entry_date, location, officer_name, title_en, title_bn,
        body_en, body_bn, image_url, photo_place, photo_date, consent_recorded, is_illustration,
        status, ai_assisted_draft, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertDiary.run(
      'diary-01',
      'AURA-EDU-2027-001',
      '2026-12-08',
      'Tongi Cluster, Gazipur',
      'Program Coordination Desk',
      'Listening to Parents Before Setting After-School Circle Hours',
      'লার্নিং সার্কেলের সময় নির্ধারণে অভিভাবকদের সাথে মতবিনিময়',
      'During our evening courtyard visit in Gazipur, working mothers shared that shift schedules end after 4:30 PM. Rather than imposing a rigid afternoon schedule, our literacy circles are adjusting timings so older siblings can walk safely with their parents.',
      'গাজীপুরে বিকেলে উঠান বৈঠকে কর্মজীবী মায়েরা জানান তাঁদের কাজ শেষ হয় বিকেল ৪:৩০-এর পর। তাই নির্ধারিত সময়ের বদলে অভিভাবকদের সুবিধামতো সময়ে লার্নিং সার্কেল পরিচালনার সিদ্ধান্ত নেওয়া হয়েছে।',
      '/src/assets/images/hero_community_education_1795800126023.jpg',
      'Gazipur, Bangladesh',
      '2026-12-08',
      1,
      0,
      'Published',
      0,
      '2026-12-08T10:00:00.000Z',
      '2026-12-08',
    );
    insertDiary.run(
      'diary-02',
      'AURA-CLM-2027-002',
      '2026-12-12',
      'Shyamnagar, Satkhira',
      'Climate & Environment Desk',
      'Mapping Salinity-Resistant Native Saplings with Riverine Elders',
      'নদী তীরবর্তী প্রবীণদের সাথে লবণাক্ততা-সহনশীল দেশীয় চারা নির্বাচন',
      'Community elders walked two embankment stretches with our volunteers to mark spots where tidal water pools during peak monsoon. Only local salinity-tolerant species sourced from neighborhood nurseries are being budgeted for pre-monsoon planting.',
      'ভরা বর্ষায় যেখানে জোয়ারের পানি জমে থাকে, স্থানীয় প্রবীণরা স্বেচ্ছাসেবকদের সাথে সেই স্থানগুলো চিহ্নিত করেছেন। কেবল স্থানীয় নার্সারির লবণাক্ততা-সহনশীল দেশীয় চারাই বাজেটে রাখা হয়েছে।',
      '/src/assets/images/hero_climate_resilience_1795800126185.jpg',
      'Satkhira, Bangladesh',
      '2026-12-12',
      1,
      0,
      'Published',
      0,
      '2026-12-12T10:00:00.000Z',
      '2026-12-12',
    );
    insertDiary.run(
      'diary-03',
      'AURA-HUM-2027-003',
      '2026-12-14',
      'Trishal, Mymensingh',
      'Community Wellbeing Desk',
      'Draft Field Note: Preparing Physician Referral Checklists',
      'খসড়া মাঠ নোট: চিকিৎসক রেফারেল চেকলিস্ট প্রস্তুতি',
      'Internal draft preparing bilingual referral cards for expectant mothers ahead of pilot outreach confirmation.',
      'পাইলট ক্যাম্পের আগে গর্ভবতী মায়েদের জন্য দ্বিভাষিক রেফারেল কার্ড প্রস্তুতির অভ্যন্তরীণ খসড়া।',
      '',
      'Mymensingh, Bangladesh',
      '2026-12-14',
      1,
      0,
      'Draft',
      0,
      '2026-12-14T10:00:00.000Z',
      '2026-12-14',
    );
  }
}

// --- Mapping Helpers ---

export function getLegalProfile(): LegalProfile {
  const row = db
    .prepare('SELECT value_json FROM settings WHERE key = ?')
    .get('legal_profile') as { value_json: string } | undefined;
  if (!row) return DEFAULT_LEGAL_PROFILE;
  try {
    return { ...DEFAULT_LEGAL_PROFILE, ...JSON.parse(row.value_json) };
  } catch {
    return DEFAULT_LEGAL_PROFILE;
  }
}

export function saveLegalProfile(profile: LegalProfile): LegalProfile {
  const updated = { ...profile, lastUpdated: new Date().toISOString().slice(0, 10) };
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run('legal_profile', JSON.stringify(updated), new Date().toISOString());
  return updated;
}

export function getProgramPopup(): ProgramPopupConfig {
  const row = db
    .prepare('SELECT value_json FROM settings WHERE key = ?')
    .get('program_popup') as { value_json: string } | undefined;
  if (!row) return DEFAULT_PROGRAM_POPUP;
  try {
    return { ...DEFAULT_PROGRAM_POPUP, ...JSON.parse(row.value_json) };
  } catch {
    return DEFAULT_PROGRAM_POPUP;
  }
}

export function saveProgramPopup(popup: ProgramPopupConfig): ProgramPopupConfig {
  const updated = { ...popup, updatedAt: new Date().toISOString().slice(0, 10) };
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run('program_popup', JSON.stringify(updated), new Date().toISOString());
  return updated;
}

export function listUploadedFiles(): UploadedFileItem[] {
  const rows = db.prepare('SELECT * FROM uploaded_files ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    fileName: String(r.file_name),
    originalName: String(r.original_name),
    fileType: r.file_type === 'pdf' ? 'pdf' : 'image',
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes) || 0,
    url: String(r.url),
    uploadedBy: String(r.uploaded_by),
    createdAt: String(r.created_at),
  }));
}

export function insertUploadedFile(item: UploadedFileItem): void {
  db.prepare(`
    INSERT INTO uploaded_files (
      id, file_name, original_name, file_type, mime_type, size_bytes, url, uploaded_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    item.id,
    item.fileName,
    item.originalName,
    item.fileType,
    item.mimeType,
    item.sizeBytes,
    item.url,
    item.uploadedBy,
    item.createdAt,
  );
}

export function getUploadedFileById(id: string): UploadedFileItem | null {
  const r = db.prepare('SELECT * FROM uploaded_files WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: String(r.id),
    fileName: String(r.file_name),
    originalName: String(r.original_name),
    fileType: r.file_type === 'pdf' ? 'pdf' : 'image',
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes) || 0,
    url: String(r.url),
    uploadedBy: String(r.uploaded_by),
    createdAt: String(r.created_at),
  };
}

export function updateUploadedFileName(id: string, originalName: string): void {
  db.prepare('UPDATE uploaded_files SET original_name = ? WHERE id = ?').run(originalName, id);
}

export function deleteUploadedFileRecord(id: string): void {
  db.prepare('DELETE FROM uploaded_files WHERE id = ?').run(id);
}

// Only a hash is stored, so a leaked database does not contain usable sessions.
function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function saveAdminSession(token: string, userId: string, expiresAt: number): void {
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(Date.now());
  db.prepare(`
    INSERT INTO admin_sessions (token, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(token) DO UPDATE SET
      user_id = excluded.user_id,
      expires_at = excluded.expires_at
  `).run(hashSessionToken(token), userId, expiresAt, new Date().toISOString());
}

export function getAdminSessionUser(token: string): AdminUser | null {
  const row = db.prepare(`
    SELECT u.id, u.email, u.full_name, u.role, u.mfa_enabled, u.totp_enabled, u.created_at, s.expires_at
    FROM admin_sessions s
    JOIN admin_users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(hashSessionToken(token)) as Record<string, unknown> | undefined;
  if (!row) return null;
  if (Number(row.expires_at) < Date.now()) {
    deleteAdminSession(token);
    return null;
  }
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name),
    role: row.role as AdminRole,
    mfaEnabled: Boolean(row.mfa_enabled),
    totpEnabled: Boolean(row.totp_enabled),
    createdAt: String(row.created_at),
  };
}

export function deleteAdminSession(token: string): void {
  db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(hashSessionToken(token));
}

/** Sign a user out everywhere, except the session given in keepToken. */
export function deleteUserSessions(userId: string, keepToken = ''): void {
  db.prepare('DELETE FROM admin_sessions WHERE user_id = ? AND token != ?').run(userId, hashSessionToken(keepToken));
}

export function resetTwoFactor(userId: string): void {
  db.prepare('UPDATE admin_users SET totp_secret = NULL, totp_enabled = 0, totp_recovery = NULL WHERE id = ?').run(userId);
}

export function getSettingValue(key: string): string | null {
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get(key) as
    | { value_json: string }
    | undefined;
  return row ? String(row.value_json) : null;
}

export function setSettingValue(key: string, value: string): void {
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(key, value, new Date().toISOString());
}

export function mapProjectRow(r: Record<string, unknown>): Project {
  return {
    projectId: String(r.project_id),
    titleEn: String(r.title_en),
    titleBn: String(r.title_bn),
    programArea: String(r.program_area),
    status: r.status as Project['status'],
    featured: Boolean(r.featured),
    location: String(r.location),
    district: String(r.district),
    startDate: String(r.start_date),
    endDate: String(r.end_date),
    shortDescriptionEn: String(r.short_description_en),
    shortDescriptionBn: String(r.short_description_bn),
    problemStatement: String(r.problem_statement),
    objectives: JSON.parse(String(r.objectives_json || '[]')),
    targetBeneficiaries: String(r.target_beneficiaries),
    projectManager: String(r.project_manager),
    implementingPartners: String(r.implementing_partners),
    fundingSources: String(r.funding_sources),
    approvedBudgetBdt: Number(r.approved_budget_bdt) || 0,
    fundingReceivedBdt: Number(r.funding_received_bdt) || 0,
    fundingCommittedBdt: Number(r.funding_committed_bdt) || 0,
    fundingTransferredBdt: Number(r.funding_transferred_bdt) || 0,
    expenditureBdt: Number(r.expenditure_bdt) || 0,
    activities: JSON.parse(String(r.activities_json || '[]')),
    evaluationResults: String(r.evaluation_results),
    imageUrl: String(r.image_url),
    lastUpdated: String(r.last_updated),
    acceptsDonations: Boolean(r.accepts_donations),
    zakatEligible: r.zakat_eligible === undefined ? true : Boolean(r.zakat_eligible),
    photoPlace: String(r.photo_place || ''),
    photoDate: String(r.photo_date || ''),
    consentRecorded: r.consent_recorded === undefined ? true : Boolean(r.consent_recorded),
    isIllustration: Boolean(r.is_illustration),
  };
}

export function listProjects(): Project[] {
  const rows = db.prepare('SELECT * FROM projects ORDER BY featured DESC, last_updated DESC').all() as Array<Record<string, unknown>>;
  return rows.map(mapProjectRow);
}

export function getProjectById(projectId: string): Project | null {
  const row = db.prepare('SELECT * FROM projects WHERE project_id = ?').get(projectId) as Record<string, unknown> | undefined;
  return row ? mapProjectRow(row) : null;
}

export function listProjectUpdates(projectId?: string): ProjectUpdate[] {
  const rows = (
    projectId
      ? db.prepare('SELECT * FROM project_updates WHERE project_id = ? ORDER BY published_at DESC').all(projectId)
      : db.prepare('SELECT * FROM project_updates ORDER BY published_at DESC').all()
  ) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    projectId: String(r.project_id),
    publishedAt: String(r.published_at),
    title: String(r.title),
    whatHappened: String(r.what_happened),
    whereHappened: String(r.where_happened),
    whoParticipated: String(r.who_participated),
    objective: String(r.objective),
    achieved: String(r.achieved),
    evidence: String(r.evidence),
    nextSteps: String(r.next_steps),
    authorName: String(r.author_name),
    imageUrl: r.image_url ? String(r.image_url) : undefined,
  }));
}

export function listCampaigns(publishedOnly = false): Campaign[] {
  const sql = publishedOnly
    ? "SELECT * FROM campaigns WHERE status = 'Published' ORDER BY is_priority DESC, last_financial_update DESC"
    : 'SELECT * FROM campaigns ORDER BY is_priority DESC, last_financial_update DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    titleEn: String(r.title_en),
    titleBn: String(r.title_bn),
    projectId: String(r.project_id),
    objectiveEn: String(r.objective_en),
    objectiveBn: String(r.objective_bn),
    fundingTargetBdt: Number(r.funding_target_bdt) || 0,
    fundsReceivedBdt: Number(r.funds_received_bdt) || 0,
    fundsAllocatedBdt: Number(r.funds_allocated_bdt) || 0,
    fundsUtilizedBdt: Number(r.funds_utilized_bdt) || 0,
    deadline: String(r.deadline),
    isPriority: Boolean(r.is_priority),
    status: r.status as Campaign['status'],
    lastFinancialUpdate: String(r.last_financial_update),
  }));
}

export function listImpactIndicators(): ImpactIndicator[] {
  const rows = db.prepare('SELECT * FROM impact_indicators ORDER BY program_area ASC, indicator_type ASC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    programArea: String(r.program_area),
    projectId: String(r.project_id),
    district: String(r.district),
    reportingYear: String(r.reporting_year),
    beneficiaryGroup: String(r.beneficiary_group),
    indicatorType: r.indicator_type as 'Output' | 'Outcome',
    title: String(r.title),
    definition: String(r.definition),
    unit: String(r.unit),
    baseline: String(r.baseline),
    target: String(r.target),
    actualResult: String(r.actual_result),
    reportingPeriod: String(r.reporting_period),
    dataSource: String(r.data_source),
    verificationMethod: String(r.verification_method),
    verificationStatus: r.verification_status as ImpactIndicator['verificationStatus'],
    responsibleOfficer: String(r.responsible_officer),
    lastUpdated: String(r.last_updated),
  }));
}

export function listDocuments(includeConfidential = false): DocumentItem[] {
  const sql = includeConfidential
    ? 'SELECT * FROM documents ORDER BY publication_date DESC'
    : "SELECT * FROM documents WHERE confidential = 0 AND status = 'Published' ORDER BY publication_date DESC";
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    category: r.category as DocumentItem['category'],
    publicationDate: String(r.publication_date),
    reportingPeriod: String(r.reporting_period),
    version: String(r.version),
    fileSize: String(r.file_size),
    language: r.language as DocumentItem['language'],
    status: r.status as DocumentItem['status'],
    summary: String(r.summary),
    fileName: String(r.file_name),
    fileUrl: r.file_url ? String(r.file_url) : undefined,
    confidential: Boolean(r.confidential),
    projectId: r.project_id ? String(r.project_id) : undefined,
    sha256: r.sha256 ? String(r.sha256) : undefined,
  }));
}

export function listPolicies(): PolicyItem[] {
  const rows = db.prepare('SELECT * FROM policies ORDER BY category ASC, title ASC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    category: String(r.category),
    approvalStatus: r.approval_status as PolicyItem['approvalStatus'],
    version: String(r.version),
    approvalDate: String(r.approval_date || ''),
    lastUpdated: String(r.last_updated),
    summary: String(r.summary),
  }));
}

export function listNews(publishedOnly = false): NewsItem[] {
  const sql = publishedOnly
    ? "SELECT * FROM news_items WHERE status = 'Published' ORDER BY publication_date DESC"
    : 'SELECT * FROM news_items ORDER BY publication_date DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    contentType: r.content_type as NewsItem['contentType'],
    titleEn: String(r.title_en),
    titleBn: String(r.title_bn),
    summaryEn: String(r.summary_en),
    summaryBn: String(r.summary_bn),
    bodyEn: String(r.body_en),
    bodyBn: String(r.body_bn),
    location: String(r.location),
    publicationDate: String(r.publication_date),
    author: String(r.author),
    relatedProjectId: r.related_project_id ? String(r.related_project_id) : null,
    imageUrl: String(r.image_url),
    photoPlace: String(r.photo_place || ''),
    photoDate: String(r.photo_date || ''),
    consentRecorded: r.consent_recorded === undefined ? true : Boolean(r.consent_recorded),
    isIllustration: Boolean(r.is_illustration),
    seoTitle: String(r.seo_title),
    seoDescription: String(r.seo_description),
    status: r.status as NewsItem['status'],
  }));
}

export function listPartners(authorizedOnly = true): PartnerItem[] {
  const sql = authorizedOnly
    ? 'SELECT * FROM partners WHERE recognition_authorized = 1 ORDER BY name'
    : 'SELECT * FROM partners ORDER BY name';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    category: String(r.category),
    recognitionAuthorized: Boolean(r.recognition_authorized),
    description: String(r.description),
    websiteUrl: String(r.website_url),
    verifiedDate: String(r.verified_date),
    logoUrl: String(r.logo_url),
    projectId: r.project_id ? String(r.project_id) : null,
    startDate: String(r.start_date),
    endDate: String(r.end_date),
    ...(authorizedOnly ? {} : { permissionRef: String(r.permission_ref) }),
  }));
}

export function listGalleryPhotos(): GalleryPhoto[] {
  return db
    .prepare(`
      SELECT id, image_url AS imageUrl, caption_en AS captionEn, caption_bn AS captionBn,
        photo_place AS photoPlace, photo_date AS photoDate
      FROM gallery_photos ORDER BY created_at DESC
    `)
    .all() as GalleryPhoto[];
}

export function listGalleryVideos(): GalleryVideoItem[] {
  return db
    .prepare(`
      SELECT id, title_en AS titleEn, title_bn AS titleBn, category, video_url AS videoUrl, location,
        recorded_date AS recordedDate, description_en AS descriptionEn, description_bn AS descriptionBn, status
      FROM gallery_videos ORDER BY created_at DESC
    `)
    .all() as GalleryVideoItem[];
}

export function mapDonationRow(r: Record<string, unknown>): DonationRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    idempotencyKey: String(r.idempotency_key),
    donationType: r.donation_type as 'one-time' | 'recurring',
    amount: Number(r.amount),
    currency: (r.currency as CurrencyCode) || 'BDT',
    amountBdt: Number(r.amount_bdt),
    exchangeRateUsed: Number(r.exchange_rate_used) || 1,
    allocationType: r.allocation_type as 'project' | 'general',
    projectId: r.project_id ? String(r.project_id) : null,
    campaignId: r.campaign_id ? String(r.campaign_id) : null,
    paymentMethod: String(r.payment_method),
    status: r.status as DonationRecord['status'],
    isAnonymous: Boolean(r.is_anonymous),
    publicAcknowledgment: Boolean(r.public_acknowledgment),
    donorName: decryptSensitiveText(String(r.donor_name)),
    donorEmail: decryptSensitiveText(String(r.donor_email)),
    donorPhone: r.donor_phone ? decryptSensitiveText(String(r.donor_phone)) : undefined,
    isZakat: Boolean(r.is_zakat),
    occasion: (String(r.occasion || 'none') as HonoureeOccasion),
    honoureeName: String(r.honouree_name || ''),
    honoureeEmail: decryptSensitiveText(String(r.honouree_email || '')),
    honoureeMessage: String(r.honouree_message || ''),
    certificateCode: String(r.certificate_code || ''),
    recurringCancelledAt: r.recurring_cancelled_at ? String(r.recurring_cancelled_at) : null,
    matchedPledgeId: r.matched_pledge_id ? String(r.matched_pledge_id) : null,
    matchedAmountBdt: Number(r.matched_amount_bdt) || 0,
    fundraiserSlug: r.fundraiser_slug ? String(r.fundraiser_slug) : null,
    sandboxMode: Boolean(r.sandbox_mode),
    createdAt: String(r.created_at),
    verifiedAt: r.verified_at ? String(r.verified_at) : null,
  };
}

export function listDonations(): DonationRecord[] {
  const rows = db.prepare('SELECT * FROM donations ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map(mapDonationRow);
}

const DEFAULT_EXCHANGE_RATES: ExchangeRatesConfig = {
  usdToBdt: 120,
  gbpToBdt: 152,
  rateDate: '2026-12-16',
  sourceNote: 'Admin-set institutional reference rate',
  internationalGatewayEnabled: false,
  recurringGatewayEnabled: false,
  updatedAt: '2026-12-16',
};

/** Add (sign 1) or remove (sign -1) one donation from the public totals. Sandbox records never count. */
export function applyDonationToTotals(d: Record<string, unknown>, sign: 1 | -1): void {
  if (d.sandbox_mode) return;
  shiftDonationTotals(d, sign);
}

function shiftDonationTotals(d: Record<string, unknown>, sign: 1 | -1): void {
  const amount = sign * (Number(d.amount_bdt) || 0);
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(
    'UPDATE projects SET funding_received_bdt = MAX(0, funding_received_bdt + ?), last_updated = ? WHERE project_id = ?',
  ).run(amount, today, d.project_id ?? null);
  db.prepare(
    'UPDATE campaigns SET funds_received_bdt = MAX(0, funds_received_bdt + ?), last_financial_update = ? WHERE id = ?',
  ).run(amount, today, d.campaign_id ?? null);
  db.prepare(
    'UPDATE matching_pledges SET matched_so_far_bdt = MIN(cap_bdt, MAX(0, matched_so_far_bdt + ?)) WHERE id = ?',
  ).run(sign * (Number(d.matched_amount_bdt) || 0), d.matched_pledge_id ?? null);
  db.prepare('UPDATE personal_fundraisers SET raised_bdt = MAX(0, raised_bdt + ?) WHERE slug = ?').run(
    amount,
    d.fundraiser_slug ?? null,
  );
}

/** Earlier versions added sandbox test gifts to the public totals; take them out once. */
function removeSandboxGiftsFromTotals(): void {
  db.transaction(() => {
    if (getSettingValue('sandbox_totals_removed_v1')) return;
    const rows = db.prepare("SELECT * FROM donations WHERE sandbox_mode = 1 AND status = 'verified'").all();
    for (const row of rows as Array<Record<string, unknown>>) shiftDonationTotals(row, -1);
    setSettingValue('sandbox_totals_removed_v1', 'true');
  })();
}

export function getExchangeRates(): ExchangeRatesConfig {
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get('exchange_rates') as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_EXCHANGE_RATES;
  try {
    return { ...DEFAULT_EXCHANGE_RATES, ...JSON.parse(row.value_json) };
  } catch {
    return DEFAULT_EXCHANGE_RATES;
  }
}

export function saveExchangeRates(cfg: ExchangeRatesConfig): ExchangeRatesConfig {
  const updated = { ...cfg, updatedAt: new Date().toISOString().slice(0, 10) };
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run('exchange_rates', JSON.stringify(updated), new Date().toISOString());
  return updated;
}

export function listProjectUnitCosts(activeOnly = false): ProjectUnitCost[] {
  const sql = activeOnly
    ? 'SELECT * FROM project_unit_costs WHERE active = 1 ORDER BY project_id ASC, unit_amount_bdt ASC'
    : 'SELECT * FROM project_unit_costs ORDER BY project_id ASC, unit_amount_bdt ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    projectId: String(r.project_id),
    budgetLineLabel: String(r.budget_line_label),
    unitAmountBdt: Number(r.unit_amount_bdt) || 0,
    outcomeEn: String(r.outcome_en),
    outcomeBn: String(r.outcome_bn),
    active: Boolean(r.active),
    updatedAt: String(r.updated_at),
  }));
}

export function listMatchingPledges(): MatchingPledge[] {
  const rows = db.prepare('SELECT * FROM matching_pledges ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    projectId: r.project_id ? String(r.project_id) : null,
    sponsorName: String(r.sponsor_name),
    pledgeTitleEn: String(r.pledge_title_en),
    pledgeTitleBn: String(r.pledge_title_bn),
    signedAgreementRef: String(r.signed_agreement_ref),
    signedDate: String(r.signed_date),
    capBdt: Number(r.cap_bdt) || 0,
    matchedSoFarBdt: Number(r.matched_so_far_bdt) || 0,
    startDate: String(r.start_date),
    endDate: String(r.end_date),
    active: Boolean(r.active),
    createdAt: String(r.created_at),
  }));
}

export function listPersonalFundraisers(approvedOnly = false): PersonalFundraiser[] {
  const sql = approvedOnly
    ? "SELECT * FROM personal_fundraisers WHERE status = 'Approved' ORDER BY approved_at DESC, created_at DESC"
    : 'SELECT * FROM personal_fundraisers ORDER BY created_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    projectId: String(r.project_id),
    organizerName: String(r.organizer_name),
    organizerDistrict: String(r.organizer_district),
    titleEn: String(r.title_en),
    titleBn: String(r.title_bn),
    storyEn: String(r.story_en),
    storyBn: String(r.story_bn),
    goalBdt: Number(r.goal_bdt) || 0,
    raisedBdt: Number(r.raised_bdt) || 0,
    status: r.status as PersonalFundraiser['status'],
    moderationNotes: String(r.moderation_notes || ''),
    createdAt: String(r.created_at),
    approvedAt: r.approved_at ? String(r.approved_at) : null,
  }));
}

export function listVolunteerHours(approvedOnly = false, includeEmail = false): VolunteerHourEntry[] {
  const sql = approvedOnly
    ? "SELECT * FROM volunteer_hours WHERE status = 'Approved' ORDER BY activity_date DESC"
    : 'SELECT * FROM volunteer_hours ORDER BY created_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    volunteerName: String(r.volunteer_name),
    ...(includeEmail ? { volunteerEmail: decryptSensitiveText(String(r.volunteer_email || '')) } : {}),
    projectId: r.project_id ? String(r.project_id) : null,
    district: String(r.district),
    activityTitle: String(r.activity_title),
    activityDate: String(r.activity_date),
    hours: Number(r.hours) || 0,
    notes: String(r.notes || ''),
    status: r.status as VolunteerHourEntry['status'],
    reviewedBy: String(r.reviewed_by || ''),
    createdAt: String(r.created_at),
    reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
  }));
}

export function listFieldDiaries(publishedOnly = false): FieldDiaryEntry[] {
  const sql = publishedOnly
    ? "SELECT * FROM field_diaries WHERE status = 'Published' ORDER BY entry_date DESC"
    : 'SELECT * FROM field_diaries ORDER BY entry_date DESC, created_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    projectId: String(r.project_id),
    entryDate: String(r.entry_date),
    location: String(r.location),
    officerName: String(r.officer_name),
    titleEn: String(r.title_en),
    titleBn: String(r.title_bn),
    bodyEn: String(r.body_en),
    bodyBn: String(r.body_bn),
    imageUrl: String(r.image_url || ''),
    photoPlace: String(r.photo_place || ''),
    photoDate: String(r.photo_date || ''),
    consentRecorded: Boolean(r.consent_recorded),
    isIllustration: Boolean(r.is_illustration),
    status: r.status as FieldDiaryEntry['status'],
    aiAssistedDraft: Boolean(r.ai_assisted_draft),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function listNewsletterSubscribers(): NewsletterSubscriber[] {
  const rows = db
    .prepare('SELECT id, email, consent_date, status, confirmed_at, unsubscribed_at FROM newsletter_subscribers ORDER BY consent_date DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    email: String(r.email),
    consentDate: String(r.consent_date),
    status: r.status as NewsletterSubscriber['status'],
    confirmedAt: r.confirmed_at ? String(r.confirmed_at) : null,
    unsubscribedAt: r.unsubscribed_at ? String(r.unsubscribed_at) : null,
  }));
}

export function listNewsletterIssues(): NewsletterIssue[] {
  const rows = db.prepare('SELECT * FROM newsletter_issues ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    monthLabel: String(r.month_label),
    subjectEn: String(r.subject_en),
    subjectBn: String(r.subject_bn),
    projectUpdateId: r.project_update_id ? String(r.project_update_id) : null,
    projectUpdateSummaryEn: String(r.project_update_summary_en),
    projectUpdateSummaryBn: String(r.project_update_summary_bn),
    financialSummaryEn: String(r.financial_summary_en),
    financialSummaryBn: String(r.financial_summary_bn),
    status: r.status as NewsletterIssue['status'],
    sentAt: r.sent_at ? String(r.sent_at) : null,
    recipientCount: Number(r.recipient_count) || 0,
    createdAt: String(r.created_at),
  }));
}

export function getMonthlyAiSpentUsd(monthKey = new Date().toISOString().slice(0, 7)): number {
  const row = db
    .prepare('SELECT spent_usd FROM ai_usage_monthly WHERE month_key = ?')
    .get(monthKey) as { spent_usd: number } | undefined;
  return Number(row?.spent_usd) || 0;
}

export function recordAiUsage(
  endpoint: string,
  model: string,
  inputChars: number,
  outputChars: number,
  estimatedCostUsd: number,
  statusCode: number,
): void {
  const nowIso = new Date().toISOString();
  const monthKey = nowIso.slice(0, 7);
  db.transaction(() => {
    db.prepare(`
      INSERT INTO ai_usage_logs (
        id, month_key, endpoint, model, input_chars, output_chars, estimated_cost_usd, status_code, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(generateSafeId('AIL'), monthKey, endpoint, model, inputChars, outputChars, estimatedCostUsd, statusCode, nowIso);

    db.prepare(`
      INSERT INTO ai_usage_monthly (month_key, spent_usd, requests_count, updated_at)
      VALUES (?, ?, 1, ?)
      ON CONFLICT(month_key) DO UPDATE SET
        spent_usd = spent_usd + excluded.spent_usd,
        requests_count = requests_count + 1,
        updated_at = excluded.updated_at
    `).run(monthKey, estimatedCostUsd, nowIso);
  })();
}

export function listHeroSlides(): HeroSlide[] {
  const rows = db.prepare('SELECT * FROM hero_slides ORDER BY display_order ASC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    headingEn: String(r.heading_en),
    headingBn: String(r.heading_bn),
    descriptionEn: String(r.description_en),
    descriptionBn: String(r.description_bn),
    imageUrl: String(r.image_url),
    photoPlace: String(r.photo_place || ''),
    photoDate: String(r.photo_date || ''),
    consentRecorded: r.consent_recorded === undefined ? true : Boolean(r.consent_recorded),
    isIllustration: Boolean(r.is_illustration),
    imagePosition: (r.image_position as HeroSlide['imagePosition']) || 'center',
    primaryCtaLabelEn: String(r.primary_cta_label_en),
    primaryCtaLabelBn: String(r.primary_cta_label_bn),
    primaryCtaHref: String(r.primary_cta_href),
    secondaryCtaLabelEn: String(r.secondary_cta_label_en),
    secondaryCtaLabelBn: String(r.secondary_cta_label_bn),
    secondaryCtaHref: String(r.secondary_cta_href),
    textAlignment: (r.text_alignment as HeroSlide['textAlignment']) || 'left',
    overlayIntensity: Number(r.overlay_intensity) || 0.6,
    status: r.status as HeroSlide['status'],
    displayOrder: Number(r.display_order) || 1,
    startDate: String(r.start_date || ''),
    endDate: String(r.end_date || ''),
    theme: String(r.theme || ''),
  }));
}

export function computeFinancialTransparency(): FinancialBreakdown {
  const projects = listProjects();
  const generalDonationsRow = db
    .prepare(
      "SELECT COALESCE(SUM(amount_bdt), 0) as total FROM donations WHERE status = 'verified' AND allocation_type = 'general' AND sandbox_mode = 0",
    )
    .get() as { total: number };

  const projectReceived = projects.reduce((sum, p) => sum + p.fundingReceivedBdt, 0);
  const projectCommitted = projects.reduce((sum, p) => sum + p.fundingCommittedBdt, 0);
  const projectTransferred = projects.reduce((sum, p) => sum + p.fundingTransferredBdt, 0);
  const projectSpent = projects.reduce((sum, p) => sum + p.expenditureBdt, 0);

  const fundsReceivedBdt = projectReceived + (Number(generalDonationsRow?.total) || 0);
  const fundsSpentBdt = projectSpent;
  const fundsRemainingBdt = Math.max(0, fundsReceivedBdt - fundsSpentBdt);

  const legal = getLegalProfile();
  return {
    fundsReceivedBdt,
    fundsCommittedBdt: projectCommitted,
    fundsTransferredBdt: projectTransferred,
    fundsSpentBdt,
    fundsRemainingBdt,
    adminOperationalBdt: 0,
    programExpenditureBdt: projectSpent,
    reportingPeriod: 'FY 2026–2027 (Live Verified Ledger)',
    auditStatus: legal.auditStatus,
    lastUpdated: new Date().toISOString().slice(0, 10),
  };
}

export function listFundingOpportunities(): FundingOpportunity[] {
  const rows = db.prepare('SELECT * FROM funding_opportunities ORDER BY deadline ASC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    donorType: r.donor_type as FundingOpportunity['donorType'],
    organization: String(r.organization),
    deadline: String(r.deadline),
    stage: r.stage as FundingOpportunity['stage'],
    focalOfficer: String(r.focal_officer),
    notes: String(r.notes),
    updatedAt: String(r.updated_at),
  }));
}

export function listSubmissions(): SubmissionItem[] {
  const rows = db.prepare('SELECT * FROM submissions ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    trackingCode: String(r.tracking_code),
    formType: r.form_type as SubmissionItem['formType'],
    fullName: decryptSensitiveText(String(r.full_name)),
    email: decryptSensitiveText(String(r.email)),
    organization: String(r.organization),
    district: String(r.district),
    subject: String(r.subject),
    message: decryptSensitiveText(String(r.message)),
    consentGiven: Boolean(r.consent_given),
    status: r.status as SubmissionItem['status'],
    createdAt: String(r.created_at),
  }));
}

export function listSafeguardingReports(): SafeguardingReport[] {
  const rows = db.prepare('SELECT * FROM safeguarding_reports ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    referenceCode: String(r.reference_code),
    concernType: String(r.concern_type),
    isAnonymous: Boolean(r.is_anonymous),
    reporterName: decryptSensitiveText(String(r.reporter_name)),
    reporterContact: decryptSensitiveText(String(r.reporter_contact)),
    incidentLocation: decryptSensitiveText(String(r.incident_location)),
    incidentDate: decryptSensitiveText(String(r.incident_date)),
    description: decryptSensitiveText(String(r.description)),
    status: r.status as SafeguardingReport['status'],
    redacted: Boolean(r.redacted),
    createdAt: String(r.created_at),
  }));
}

export function listCommunityVerifications(verifiedOnly = false): CommunityVerification[] {
  const sql = verifiedOnly
    ? "SELECT * FROM community_verifications WHERE status = 'Verified' ORDER BY created_at DESC"
    : 'SELECT * FROM community_verifications ORDER BY created_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    projectId: String(r.project_id),
    district: String(r.district),
    unionOrArea: String(r.union_or_area),
    deliveredAsStated: r.delivered_as_stated as CommunityVerification['deliveredAsStated'],
    rating: Number(r.rating) || 5,
    feedback: String(r.feedback),
    status: r.status as CommunityVerification['status'],
    moderatorNotes: String(r.moderator_notes || ''),
    createdAt: String(r.created_at),
  }));
}

export function listAdminUsers(): AdminUser[] {
  const rows = db
    .prepare('SELECT id, email, full_name, role, mfa_enabled, totp_enabled, created_at FROM admin_users ORDER BY created_at ASC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    email: String(r.email),
    fullName: String(r.full_name),
    role: r.role as AdminRole,
    mfaEnabled: Boolean(r.mfa_enabled),
    totpEnabled: Boolean(r.totp_enabled),
    createdAt: String(r.created_at),
  }));
}

export function writeAuditLog(
  actorEmail: string,
  actorRole: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
): void {
  const id = generateSafeId('AUD');
  const createdAt = new Date().toISOString();
  const prevRow = db
    .prepare("SELECT entry_hash FROM audit_logs WHERE entry_hash != '' ORDER BY created_at DESC, rowid DESC LIMIT 1")
    .get() as { entry_hash: string } | undefined;
  const prevHash = prevRow ? String(prevRow.entry_hash) : 'GENESIS';
  const entryHash = computeAuditEntryHash(prevHash, {
    id,
    actorEmail,
    actorRole,
    action,
    targetType,
    targetId,
    summary,
    createdAt,
  });

  db.prepare(`
    INSERT INTO audit_logs (id, actor_email, actor_role, action, target_type, target_id, summary, prev_hash, entry_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    actorEmail,
    actorRole,
    action,
    targetType,
    targetId,
    summary,
    prevHash,
    entryHash,
    createdAt,
  );
}

export function verifyAuditLogChain(): { valid: boolean; checkedCount: number; brokenAtId?: string } {
  const rows = db
    .prepare("SELECT * FROM audit_logs WHERE entry_hash != '' ORDER BY created_at ASC, rowid ASC")
    .all() as Array<Record<string, unknown>>;
  let expectedPrev = 'GENESIS';
  for (const r of rows) {
    const prevHash = String(r.prev_hash || '');
    const entryHash = String(r.entry_hash || '');
    if (prevHash !== expectedPrev) {
      return { valid: false, checkedCount: rows.length, brokenAtId: String(r.id) };
    }
    const recomputed = computeAuditEntryHash(prevHash, {
      id: String(r.id),
      actorEmail: String(r.actor_email),
      actorRole: String(r.actor_role),
      action: String(r.action),
      targetType: String(r.target_type),
      targetId: String(r.target_id),
      summary: String(r.summary),
      createdAt: String(r.created_at),
    });
    if (recomputed !== entryHash) {
      return { valid: false, checkedCount: rows.length, brokenAtId: String(r.id) };
    }
    expectedPrev = entryHash;
  }
  return { valid: true, checkedCount: rows.length };
}

export function listAuditLogs(limit = 100): AuditLogEntry[] {
  const rows = db
    .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC, rowid DESC LIMIT ?')
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    actorEmail: String(r.actor_email),
    actorRole: String(r.actor_role),
    action: String(r.action),
    targetType: String(r.target_type),
    targetId: String(r.target_id),
    summary: String(r.summary),
    prevHash: r.prev_hash ? String(r.prev_hash) : undefined,
    entryHash: r.entry_hash ? String(r.entry_hash) : undefined,
    createdAt: String(r.created_at),
  }));
}
