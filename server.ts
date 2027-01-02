import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import QRCode from 'qrcode';
import {
  applyDonationToTotals,
  computeFinancialTransparency,
  db,
  deleteUserSessions,
  deleteUploadedFileRecord,
  getExchangeRates,
  getLegalProfile,
  getMonthlyAiSpentUsd,
  getProgramPopup,
  getProjectById,
  getUploadedFileById,
  initializeDatabase,
  insertUploadedFile,
  listAdminUsers,
  listAuditLogs,
  listCampaigns,
  listCommunityVerifications,
  listDocuments,
  listDonations,
  listFieldDiaries,
  listFundingOpportunities,
  listHeroSlides,
  listImpactIndicators,
  listMatchingPledges,
  listNews,
  listNewsletterIssues,
  listNewsletterSubscribers,
  listGalleryPhotos,
  listGalleryVideos,
  listPartners,
  listPersonalFundraisers,
  listPolicies,
  listProjectUnitCosts,
  listProjectUpdates,
  listProjects,
  listSafeguardingReports,
  listSubmissions,
  listUploadedFiles,
  listVolunteerHours,
  mapDonationRow,
  resetTwoFactor,
  saveExchangeRates,
  saveLegalProfile,
  saveProgramPopup,
  updateUploadedFileName,
  verifyAuditLogChain,
  writeAuditLog,
} from './server/db.ts';
import { saveBeforeResponding, saveDatabase, temporaryStorage } from './server/cloud-storage.ts';
import { deleteUploadFile, readUploadFile, saveUploadFile } from './server/uploads.ts';
import { BACKUP_DIR, getBackupStatus, runBackup, startMaintenance } from './server/maintenance.ts';
import {
  AiServiceError,
  answerPublicQuestion,
  generateAdminDraft,
  getMonthlyCostCapUsd,
} from './server/ai.ts';
import {
  AI_TRAINING_BOTS,
  type AuthedRequest,
  UNKNOWN_USER_HASH,
  blockUnwantedBots,
  buildOtpAuthUri,
  clearFailedLoginAttempts,
  consumeTotpCode,
  createBotCheck,
  createMfaChallengeToken,
  createRateLimiter,
  createSessionToken,
  decryptSensitiveText,
  detectUploadMagicType,
  encryptSensitiveText,
  generateRecoveryCodes,
  generateSafeId,
  generateTotpSecret,
  getLoginLockoutStatus,
  hashPassword,
  recordFailedLoginAttempt,
  requireAuth,
  requireBotCheck,
  requireModulePermission,
  revokeSessionToken,
  safeStringEqual,
  sanitizeText,
  useRecoveryCode,
  validateStrongPassword,
  verifyEnvPasscode,
  verifyMfaChallengeToken,
  verifyPassword,
} from './server/security.ts';
import {
  buildAnnualReportData,
  buildIatiActivityXml,
  calculateMatchedContribution,
  calculateProjectProgress,
  canAccessAdminModule,
  canModifyUploadedFile,
  canPublishPhotoRecord,
  canTransitionWorkflow,
  computeMatchingPledgeProgress,
  convertToBdt,
  formatDonationReference,
  getActiveHeroSlides,
  getPartnerInputError,
  isSafeUrl,
  parseVideoUrl,
  normalizeWhatsappUrl,
  sumApprovedVolunteerHours,
  validateDonationInput,
  validateUploadMeta,
} from './src/shared/auraLogic.ts';
import type { AdminRole, CurrencyCode, HonoureeOccasion, WorkflowStatus } from './src/shared/types.ts';

// Production unless `npm run dev` asks for the Vite dev server, which serves source files.
const isProd = process.env.NODE_ENV === 'production' || !process.argv.includes('--dev');

initializeDatabase();
if (temporaryStorage) {
  console.warn('GCS_BUCKET is not set: on Cloud Run every record and upload is lost when this instance stops.');
}
if (isProd && (process.env.FIELD_ENCRYPTION_KEY || '').trim().length < 16) {
  console.warn('FIELD_ENCRYPTION_KEY is not set: the encryption key is stored in the same database as the data it protects.');
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
if (isProd) app.set('env', 'production'); // otherwise error pages show server file paths
// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Dev needs inline scripts, websockets and framing for Vite HMR and the AI Studio preview.
  const scriptSrc = isProd ? "script-src 'self';" : "script-src 'self' 'unsafe-inline';";
  const connectSrc = isProd ? "connect-src 'self';" : "connect-src 'self' https: ws: wss:;";
  const frameAncestors = isProd ? " frame-ancestors 'self';" : '';
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; ${scriptSrc} style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; ${connectSrc} frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com; media-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self';${frameAncestors}`,
  );
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (isProd) res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (/^\/(api|admin)(\/|$)/i.test(req.path)) res.setHeader('X-Robots-Tag', 'noindex');
  // Receipts, sessions and staff data must not stay in browser or proxy caches.
  if (/^\/api\/(?!public\/bootstrap)/i.test(req.path)) res.setHeader('Cache-Control', 'no-store');
  next();
});

if (isProd) app.use(blockUnwantedBots); // in dev, Vite serves files from /node_modules/.vite
app.use('/api', createRateLimiter(60_000, 300));
app.use(saveBeforeResponding);

// Staff requests are checked before their body is read, so strangers cannot make the server parse 20 MB.
app.use('/api/admin/upload', requireAuth, express.json({ limit: '20mb' }));
app.use('/api/admin', requireAuth, express.json({ limit: '2mb' }));
app.use(express.json({ limit: '100kb' }));

const authLimiter = createRateLimiter(60_000, 20);
const publicWriteLimiter = createRateLimiter(60_000, 30);
const codeLookupLimiter = createRateLimiter(60_000, 20);
const aiPublicLimiter = createRateLimiter(60_000, 12);
const aiDailyLimiter = createRateLimiter(24 * 60 * 60_000, 100);

app.get('/api/bot-check', (_req, res) => {
  res.json(createBotCheck());
});

/** Express 4 does not catch rejected promises; without this one would stop the whole server. */
function asyncRoute(handler: (req: AuthedRequest, res: express.Response) => Promise<void>): express.RequestHandler {
  return (req, res, next) => void handler(req, res).catch(next);
}

const UPLOAD_MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  pdf: 'application/pdf',
};

// Safely serve uploaded images and PDFs
app.get('/uploads/:filename', async (req, res) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|jfif|webp|gif|bmp|pdf)$/.test(filename)) {
    res.status(400).send('Invalid file identifier.');
    return;
  }
  let bytes: Buffer | null;
  try {
    bytes = await readUploadFile(filename);
  } catch (err) {
    console.error(err);
    res.status(503).send('File temporarily unavailable.');
    return;
  }
  if (!bytes) {
    res.status(404).send('File not found.');
    return;
  }
  const ext = path.extname(filename).slice(1).toLowerCase();
  const mime = UPLOAD_MIME_BY_EXT[ext] || 'application/octet-stream';
  res.setHeader('Content-Type', mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    req.query.download === '1'
      ? `attachment; filename="${filename}"`
      : `inline; filename="${filename}"`,
  );
  res.send(bytes);
});

// ============================================================
// TECHNICAL SEO: ROBOTS.TXT & XML SITEMAP
// ============================================================

app.get('/robots.txt', (_req, res) => {
  const baseUrl = process.env.APP_URL || 'http://localhost:3000';
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/admin',
      '',
      ...[...AI_TRAINING_BOTS, 'Google-Extended', 'Applebot-Extended'].map((bot) => `User-agent: ${bot}`),
      'Disallow: /',
      '',
      `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
    ].join('\n'),
  );
});

app.get('/sitemap.xml', (_req, res) => {
  const baseUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const staticRoutes = [
    '/',
    '/about',
    '/our-work',
    '/projects',
    '/impact',
    '/transparency',
    '/transparency/report-concern',
    '/verify',
    '/governance',
    '/partners',
    '/gallery',
    '/annual-report',
    '/privacy',
    '/donate',
    '/zakat',
    '/my-gift',
    '/fundraisers',
    '/field-diaries',
    '/rights',
    '/community-voice',
    '/get-involved',
    '/news',
    '/contact',
  ];
  const projects = listProjects();
  const news = listNews(true);

  const urls = [
    ...staticRoutes.map((r) => `${baseUrl}${r}`),
    ...projects.map((p) => `${baseUrl}/projects/${encodeURIComponent(p.projectId)}`),
    ...news.map((n) => `${baseUrl}/news/${encodeURIComponent(n.slug)}`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

// ============================================================
// PUBLIC READ APIs (Zero PII, Zero Confidential Docs)
// ============================================================

app.get('/api/public/bootstrap', (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const slides = getActiveHeroSlides(listHeroSlides(), today);
  const projects = listProjects();
  const updates = listProjectUpdates();
  const campaigns = listCampaigns(true);
  const financial = computeFinancialTransparency();
  const indicators = listImpactIndicators();
  const documents = listDocuments(false);
  const policies = listPolicies();
  const news = listNews(true);
  const partners = listPartners(true);
  const legal = getLegalProfile();
  const popup = getProgramPopup();
  const exchangeRates = getExchangeRates();
  const unitCosts = listProjectUnitCosts(true);
  const matchingPledges = listMatchingPledges().filter(
    (p) => computeMatchingPledgeProgress(p, today).isActive,
  );
  const fundraisers = listPersonalFundraisers(true);
  const approvedVolunteerHoursList = listVolunteerHours(true, false);
  const fieldDiaries = listFieldDiaries(true);

  const verifiedVolunteersCount = (
    db
      .prepare("SELECT COUNT(*) as c FROM submissions WHERE form_type IN ('volunteer','professional-volunteer','internship')")
      .get() as { c: number }
  ).c;

  res.json({
    slides,
    projects: projects.map((p) => ({
      ...p,
      verifiedProgressPercent: calculateProjectProgress(p.activities),
    })),
    updates: updates.slice(0, 6),
    campaigns,
    financial,
    indicators,
    documents,
    policies,
    news,
    partners,
    gallery: listGalleryPhotos(),
    videos: listGalleryVideos().filter((v) => v.status === 'Published'),
    legal,
    popup,
    exchangeRates,
    unitCosts,
    matchingPledges,
    fundraisers,
    volunteerLogs: approvedVolunteerHoursList.slice(0, 20),
    fieldDiaries,
    communityVerifications: listCommunityVerifications(true).slice(0, 30),
    verifiedSummary: {
      activeOrFundraisingProjects: projects.filter((p) => p.status === 'Active' || p.status === 'Fundraising').length,
      plannedProjects: projects.filter((p) => p.status === 'Planned').length,
      completedProjects: projects.filter((p) => p.status === 'Completed').length,
      volunteerRegistrationsLogged: verifiedVolunteersCount,
      approvedVolunteerHours: sumApprovedVolunteerHours(approvedVolunteerHoursList),
      fundsReceivedBdt: financial.fundsReceivedBdt,
      fundsUtilizedBdt: financial.fundsSpentBdt,
      lastUpdated: today,
    },
  });
});

app.get('/api/public/iati.xml', (_req, res) => {
  const legal = getLegalProfile();
  const xml = buildIatiActivityXml(listProjects(), legal.fullRegisteredName);
  res.type('application/xml').send(xml);
});

app.get('/api/public/verify-authenticity', codeLookupLimiter, (req, res) => {
  const code = sanitizeText(String(req.query.code || ''), 120).trim();
  if (!code || code.length < 4) {
    res.status(400).json({ error: 'Please enter a Donation Reference, Certificate ID, or Document ID/SHA-256.' });
    return;
  }

  const upperCode = code.toUpperCase();
  const donRow = db
    .prepare('SELECT reference_code, certificate_code, amount_bdt, currency, amount, status, project_id, sandbox_mode, created_at FROM donations WHERE UPPER(reference_code) = ? OR UPPER(certificate_code) = ?')
    .get(upperCode, upperCode) as Record<string, unknown> | undefined;

  if (donRow) {
    const receiptHash = crypto
      .createHash('sha256')
      .update(`${donRow.reference_code}|${donRow.amount_bdt}|${donRow.status}|${donRow.created_at}`)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();
    res.json({
      found: true,
      type: donRow.sandbox_mode ? 'Sandbox Test Record (No Payment Received)' : donRow.certificate_code && String(donRow.certificate_code).toUpperCase() === upperCode ? 'Honouree Gift Certificate' : 'Official Donation Receipt',
      code: String(donRow.certificate_code && String(donRow.certificate_code).toUpperCase() === upperCode ? donRow.certificate_code : donRow.reference_code),
      status: String(donRow.status),
      projectId: donRow.project_id ? String(donRow.project_id) : 'General Foundation Fund',
      amountSummary: `${donRow.currency} ${donRow.amount} (BDT ${Number(donRow.amount_bdt).toLocaleString()})`,
      issuedAt: String(donRow.created_at).slice(0, 10),
      integrityHash: receiptHash,
    });
    return;
  }

  const docs = listDocuments(false);
  const matchedDoc = docs.find(
    (d) =>
      d.id.toUpperCase() === upperCode ||
      (d.sha256 && d.sha256.toLowerCase().startsWith(code.toLowerCase())),
  );
  if (matchedDoc) {
    res.json({
      found: true,
      type: 'Official Public Document',
      code: matchedDoc.id,
      status: matchedDoc.status,
      projectId: matchedDoc.projectId || 'Institutional Record',
      amountSummary: `${matchedDoc.title} (${matchedDoc.version})`,
      issuedAt: matchedDoc.publicationDate,
      integrityHash: matchedDoc.sha256 || 'Catalog Metadata Verified',
    });
    return;
  }

  res.status(404).json({
    found: false,
    error: 'No verified public receipt, certificate, or published document matched that identifier.',
  });
});

app.post('/api/community-verifications', publicWriteLimiter, requireBotCheck, (req, res) => {
  const b = req.body || {};
  if (b.honeypot && String(b.honeypot).trim().length > 0) {
    res.status(400).json({ error: 'Invalid submission.' });
    return;
  }
  const projectId = sanitizeText(b.projectId, 40);
  const project = getProjectById(projectId);
  if (!project) {
    res.status(400).json({ error: 'Please select a valid registered AURA project.' });
    return;
  }
  const district = sanitizeText(b.district, 80) || project.district;
  const unionOrArea = sanitizeText(b.unionOrArea, 120);
  const deliveredAsStated = ['Yes', 'Partially', 'Concern Raised'].includes(String(b.deliveredAsStated))
    ? String(b.deliveredAsStated)
    : 'Yes';
  const rating = Math.min(5, Math.max(1, Math.round(Number(b.rating) || 5)));
  const feedback = sanitizeText(b.feedback, 1000);
  if (unionOrArea.length < 2 || feedback.length < 10) {
    res.status(400).json({ error: 'Please provide your union/locality and at least 10 characters of field observation.' });
    return;
  }
  if (!Boolean(b.consentGiven)) {
    res.status(400).json({ error: 'Please confirm that your community feedback contains no personal contact info and agrees to moderation.' });
    return;
  }

  const id = generateSafeId('CMV');
  const createdAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO community_verifications (
      id, project_id, district, union_or_area, delivered_as_stated, rating, feedback, status, moderator_notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending Review', '', ?)
  `).run(id, projectId, district, unionOrArea, deliveredAsStated, rating, feedback, createdAt);

  res.status(201).json({
    id,
    status: 'Pending Review',
    message: 'Thank you. Your community verification report was received without storing personal identity and awaits moderator review.',
  });
});

app.get('/api/public/annual-report', (req, res) => {
  const rawYear = sanitizeText(String(req.query.year || new Date().getFullYear()), 4);
  const year = /^\d{4}$/.test(rawYear) ? rawYear : String(new Date().getFullYear());
  const data = buildAnnualReportData(year, {
    projects: listProjects(),
    donations: listDonations().filter((d) => !d.sandboxMode),
    impactIndicators: listImpactIndicators(),
    volunteerHours: listVolunteerHours(true, false),
    fieldDiaries: listFieldDiaries(true),
  });
  const financial = computeFinancialTransparency();
  const legal = getLegalProfile();
  res.json({
    report: data,
    financial,
    legalSummary: {
      fullRegisteredName: legal.fullRegisteredName,
      shortName: legal.shortName,
      registrationNumber: legal.registrationNumber,
      ngoabStatus: legal.ngoabStatus,
      auditStatus: legal.auditStatus,
    },
  });
});

app.get('/api/public/projects/:projectId', (req, res) => {
  const project = getProjectById(sanitizeText(req.params.projectId, 60));
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const updates = listProjectUpdates(project.projectId);
  const indicators = listImpactIndicators().filter((i) => i.projectId === project.projectId);
  const documents = listDocuments(false).filter((d) => d.projectId === project.projectId);
  res.json({
    project: {
      ...project,
      verifiedProgressPercent: calculateProjectProgress(project.activities),
    },
    updates,
    indicators,
    documents,
  });
});

app.get('/api/public/projects/:projectId/qr', async (req, res) => {
  const project = getProjectById(sanitizeText(req.params.projectId, 60));
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const verifyUrl = `${origin.replace(/\/$/, '')}/projects/${encodeURIComponent(project.projectId)}`;
  try {
    const svg = await QRCode.toString(verifyUrl, {
      type: 'svg',
      margin: 1,
      width: 180,
      color: { dark: '#153B3A', light: '#FFFFFF' },
    });
    res.json({ projectId: project.projectId, verifyUrl, qrSvg: svg });
  } catch {
    res.status(500).json({ error: 'Could not generate verification QR code.' });
  }
});

app.get('/api/public/donations/recent', (_req, res) => {
  // Public acknowledgment list strictly respects anonymity and opt-in consent
  const rows = db
    .prepare(`
      SELECT donor_name, amount_bdt, currency, amount, project_id, allocation_type, verified_at, sandbox_mode
      FROM donations
      WHERE status = 'verified' AND sandbox_mode = 0 AND is_anonymous = 0 AND public_acknowledgment = 1
      ORDER BY verified_at DESC
      LIMIT 15
    `)
    .all() as Array<Record<string, unknown>>;

  res.json({
    acknowledgments: rows.map((r) => ({
      donorName: decryptSensitiveText(String(r.donor_name)),
      amountBdt: Number(r.amount_bdt),
      currency: String(r.currency),
      amount: Number(r.amount),
      projectId: r.project_id ? String(r.project_id) : null,
      allocationType: String(r.allocation_type),
      verifiedAt: String(r.verified_at || ''),
      sandboxMode: Boolean(r.sandbox_mode),
    })),
  });
});

app.get('/api/public/donations/receipt/:referenceCode', codeLookupLimiter, (req, res) => {
  const ref = sanitizeText(req.params.referenceCode, 60);
  const row = db
    .prepare('SELECT * FROM donations WHERE reference_code = ?')
    .get(ref) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Donation receipt reference not found.' });
    return;
  }
  const receiptDigest = crypto
    .createHash('sha256')
    .update(`${row.reference_code}|${row.amount_bdt}|${row.status}|${row.created_at}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  res.json({
    receipt: {
      referenceCode: String(row.reference_code),
      status: String(row.status),
      donationType: String(row.donation_type),
      amount: Number(row.amount),
      currency: String(row.currency),
      amountBdt: Number(row.amount_bdt),
      allocationType: String(row.allocation_type),
      projectId: row.project_id ? String(row.project_id) : null,
      paymentMethod: String(row.payment_method),
      donorDisplayName: Boolean(row.is_anonymous) ? 'Anonymous Donor' : decryptSensitiveText(String(row.donor_name)),
      sandboxMode: Boolean(row.sandbox_mode),
      verificationSha256: receiptDigest,
      createdAt: String(row.created_at),
      verifiedAt: row.verified_at ? String(row.verified_at) : null,
    },
  });
});

// ============================================================
// SECURE SANDBOX DONATION FLOW (Server-Side Confirmation & Reconciliation)
// ============================================================

app.post('/api/donations/process', publicWriteLimiter, requireBotCheck, (req, res) => {
  const body = req.body || {};
  // Honeypot anti-spam check
  if (body.websiteUrl && String(body.websiteUrl).trim().length > 0) {
    res.status(400).json({ error: 'Invalid submission.' });
    return;
  }

  const validation = validateDonationInput({
    amount: Number(body.amount),
    currency: String(body.currency || 'BDT'),
    donationType: String(body.donationType || 'one-time'),
    allocationType: String(body.allocationType || 'general'),
    projectId: body.projectId ? String(body.projectId) : null,
    donorName: sanitizeText(body.donorName, 120),
    donorEmail: sanitizeText(body.donorEmail, 160),
    isAnonymous: Boolean(body.isAnonymous),
    paymentMethod: sanitizeText(body.paymentMethod, 80),
    honoureeEmail: sanitizeText(body.honoureeEmail, 160),
  });

  if (!validation.valid) {
    res.status(400).json({ error: validation.errors[0], errors: validation.errors });
    return;
  }

  // Ensure payment method is enabled in foundation configuration
  const legal = getLegalProfile();
  const method = legal.paymentMethods.find((m) => m.id === String(body.paymentMethod));
  if (!method || !method.enabled) {
    res.status(400).json({
      error: 'Selected payment provider is not yet active for AURA Foundation. Please use the enabled Sandbox Verification Gateway for testing.',
    });
    return;
  }

  const idempotencyKey =
    sanitizeText(body.idempotencyKey, 80) || crypto.randomBytes(16).toString('hex');

  const existing = db
    .prepare('SELECT * FROM donations WHERE idempotency_key = ?')
    .get(idempotencyKey) as Record<string, unknown> | undefined;
  if (existing) {
    res.json({
      duplicate: true,
      receipt: {
        referenceCode: String(existing.reference_code),
        status: String(existing.status),
        donationType: String(existing.donation_type),
        amount: Number(existing.amount),
        currency: String(existing.currency),
        amountBdt: Number(existing.amount_bdt),
        allocationType: String(existing.allocation_type),
        projectId: existing.project_id ? String(existing.project_id) : null,
        paymentMethod: String(existing.payment_method),
        donorDisplayName: Boolean(existing.is_anonymous) ? 'Anonymous Donor' : decryptSensitiveText(String(existing.donor_name)),
        occasion: String(existing.occasion || 'none'),
        honoureeName: String(existing.honouree_name || ''),
        honoureeMessage: String(existing.honouree_message || ''),
        certificateCode: String(existing.certificate_code || ''),
        matchedAmountBdt: Number(existing.matched_amount_bdt) || 0,
        isZakat: Boolean(existing.is_zakat),
        sandboxMode: Boolean(existing.sandbox_mode),
        createdAt: String(existing.created_at),
        verifiedAt: existing.verified_at ? String(existing.verified_at) : null,
      },
    });
    return;
  }

  const rates = getExchangeRates();
  const rawCurrency = String(body.currency || 'BDT').toUpperCase();
  const currency: CurrencyCode = rawCurrency === 'USD' ? 'USD' : rawCurrency === 'GBP' ? 'GBP' : 'BDT';
  const exchangeRateUsed = currency === 'USD' ? rates.usdToBdt : currency === 'GBP' ? rates.gbpToBdt : 1;
  const amount = Number(body.amount);
  const amountBdt = convertToBdt(amount, currency, rates);
  const allocationType = body.allocationType === 'project' ? 'project' : 'general';
  const projectId = allocationType === 'project' ? sanitizeText(body.projectId, 60) : null;

  if (projectId && !getProjectById(projectId)) {
    res.status(400).json({ error: 'Target project ID does not exist.' });
    return;
  }

  const fundraiserSlug = body.fundraiserSlug ? sanitizeText(body.fundraiserSlug, 100) : null;
  if (fundraiserSlug) {
    const fundraiser = listPersonalFundraisers(true).find((f) => f.slug === fundraiserSlug);
    if (!fundraiser) {
      res.status(400).json({ error: 'Linked personal fundraiser is not approved or does not exist.' });
      return;
    }
  }

  // Only the sandbox can self-report an outcome. Real methods stay pending until finance staff verify the payment.
  const sandboxMode = method.id === 'sandbox-gateway';
  const simulateOutcome = sanitizeText(body.simulateOutcome, 20) || 'verified';
  const finalStatus = !sandboxMode
    ? 'pending'
    : simulateOutcome === 'failed'
      ? 'failed'
      : simulateOutcome === 'pending'
        ? 'pending'
        : 'verified';

  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);
  const referenceCode = formatDonationReference(
    new Date().getFullYear(),
    crypto.randomBytes(4).toString('hex'),
  );
  const id = generateSafeId('DON');

  const validOccasions: HonoureeOccasion[] = [
    'none', 'eid', 'pohela-boishakh', 'birthday', 'in-honour', 'in-memory',
  ];
  const occasion: HonoureeOccasion = validOccasions.includes(body.occasion) ? body.occasion : 'none';
  const honoureeName = occasion !== 'none' ? sanitizeText(body.honoureeName, 120) : '';
  const honoureeEmail = occasion !== 'none' ? sanitizeText(body.honoureeEmail, 160) : '';
  const honoureeMessage = occasion !== 'none' ? sanitizeText(body.honoureeMessage, 400) : '';
  const certificateCode =
    occasion !== 'none' && honoureeName
      ? `AURA-CERT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
      : '';
  const isZakat = Boolean(body.isZakat);

  const matchingCampaign = projectId
    ? (db
        .prepare("SELECT id FROM campaigns WHERE project_id = ? AND status = 'Published' LIMIT 1")
        .get(projectId) as { id: string } | undefined)
    : undefined;

  // Real, signed matching pledge lookup (never fabricated)
  const activePledges = listMatchingPledges().filter(
    (p) =>
      computeMatchingPledgeProgress(p, today).isActive &&
      (p.projectId === projectId || p.projectId === null),
  );
  const selectedPledge = activePledges.find((p) => p.projectId === projectId) || activePledges[0] || null;
  const matchedAmountBdt =
    finalStatus === 'verified' || !sandboxMode ? calculateMatchedContribution(amountBdt, selectedPledge, today) : 0;

  db.prepare(`
    INSERT INTO donations (
      id, reference_code, idempotency_key, donation_type, amount, currency, amount_bdt, exchange_rate_used,
      allocation_type, project_id, campaign_id, payment_method, status, is_anonymous,
      public_acknowledgment, donor_name, donor_email, donor_phone, is_zakat,
      occasion, honouree_name, honouree_email, honouree_message, certificate_code,
      matched_pledge_id, matched_amount_bdt, fundraiser_slug,
      sandbox_mode, created_at, verified_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    referenceCode,
    idempotencyKey,
    body.donationType === 'recurring' ? 'recurring' : 'one-time',
    amount,
    currency,
    amountBdt,
    exchangeRateUsed,
    allocationType,
    projectId,
    matchingCampaign ? matchingCampaign.id : null,
    method.label,
    finalStatus,
    body.isAnonymous ? 1 : 0,
    body.publicAcknowledgment && !body.isAnonymous ? 1 : 0,
    body.isAnonymous ? 'Anonymous' : encryptSensitiveText(sanitizeText(body.donorName, 120)),
    encryptSensitiveText(sanitizeText(body.donorEmail, 160).toLowerCase()),
    encryptSensitiveText(sanitizeText(body.donorPhone, 40)),
    isZakat ? 1 : 0,
    occasion,
    honoureeName,
    encryptSensitiveText(honoureeEmail),
    honoureeMessage,
    certificateCode,
    matchedAmountBdt > 0 && selectedPledge ? selectedPledge.id : null,
    matchedAmountBdt,
    fundraiserSlug,
    sandboxMode ? 1 : 0,
    nowIso,
    finalStatus === 'verified' ? nowIso : null,
  );

  res.status(201).json({
    receipt: {
      referenceCode,
      status: finalStatus,
      donationType: body.donationType === 'recurring' ? 'recurring' : 'one-time',
      amount,
      currency,
      amountBdt,
      exchangeRateUsed,
      allocationType,
      projectId,
      paymentMethod: method.label,
      donorDisplayName: body.isAnonymous ? 'Anonymous Donor' : sanitizeText(body.donorName, 120),
      isZakat,
      occasion,
      honoureeName,
      honoureeMessage,
      certificateCode,
      matchedAmountBdt,
      sandboxMode,
      createdAt: nowIso,
      verifiedAt: finalStatus === 'verified' ? nowIso : null,
    },
  });
});

// ============================================================
// DONOR SELF-SERVICE PORTAL (/my-gift), P2P, VOLUNTEERS, NEWSLETTER & PUBLIC AI Q&A
// ============================================================

app.post('/api/my-gift/lookup', publicWriteLimiter, requireBotCheck, (req, res) => {
  const b = req.body || {};
  const referenceCode = sanitizeText(b.referenceCode, 60).toUpperCase();
  const donorEmail = sanitizeText(b.donorEmail, 160).toLowerCase();
  if (!referenceCode || !donorEmail) {
    res.status(400).json({ error: 'Both Donation Reference Code and Email Address are required.' });
    return;
  }
  const row = db
    .prepare('SELECT * FROM donations WHERE UPPER(reference_code) = ?')
    .get(referenceCode) as Record<string, unknown> | undefined;

  if (!row || !safeStringEqual(decryptSensitiveText(String(row.donor_email)).toLowerCase(), donorEmail)) {
    res.status(404).json({ error: 'No matching donation found for that Reference Code and Email.' });
    return;
  }
  const d = mapDonationRow(row);
  res.json({
    gift: {
      referenceCode: d.referenceCode,
      donationType: d.donationType,
      amount: d.amount,
      currency: d.currency,
      amountBdt: d.amountBdt,
      exchangeRateUsed: d.exchangeRateUsed,
      allocationType: d.allocationType,
      projectId: d.projectId,
      paymentMethod: d.paymentMethod,
      status: d.status,
      donorDisplayName: d.isAnonymous ? 'Anonymous Donor' : d.donorName,
      isZakat: d.isZakat,
      occasion: d.occasion,
      honoureeName: d.honoureeName,
      honoureeMessage: d.honoureeMessage,
      certificateCode: d.certificateCode,
      recurringCancelledAt: d.recurringCancelledAt,
      matchedAmountBdt: d.matchedAmountBdt,
      sandboxMode: d.sandboxMode,
      createdAt: d.createdAt,
      verifiedAt: d.verifiedAt,
    },
  });
});

app.post('/api/my-gift/cancel', publicWriteLimiter, requireBotCheck, (req, res) => {
  const b = req.body || {};
  const referenceCode = sanitizeText(b.referenceCode, 60).toUpperCase();
  const donorEmail = sanitizeText(b.donorEmail, 160).toLowerCase();
  if (!referenceCode || !donorEmail) {
    res.status(400).json({ error: 'Both Reference Code and Email Address are required.' });
    return;
  }
  const row = db
    .prepare('SELECT * FROM donations WHERE UPPER(reference_code) = ?')
    .get(referenceCode) as Record<string, unknown> | undefined;

  if (!row || !safeStringEqual(decryptSensitiveText(String(row.donor_email)).toLowerCase(), donorEmail)) {
    res.status(404).json({ error: 'No matching donation found.' });
    return;
  }
  if (String(row.donation_type) !== 'recurring') {
    res.status(400).json({ error: 'Only monthly sustainer pledges can be cancelled.' });
    return;
  }
  const cancelledAt = new Date().toISOString();
  db.prepare('UPDATE donations SET recurring_cancelled_at = ? WHERE id = ?').run(cancelledAt, String(row.id));
  res.json({ ok: true, recurringCancelledAt: cancelledAt });
});

app.post('/api/fundraisers', publicWriteLimiter, requireBotCheck, (req, res) => {
  const b = req.body || {};
  if (b.honeypot && String(b.honeypot).trim().length > 0) {
    res.status(400).json({ error: 'Invalid submission.' });
    return;
  }
  const projectId = sanitizeText(b.projectId, 40);
  const project = getProjectById(projectId);
  if (!project) {
    res.status(400).json({ error: 'Please link your fundraising page to a valid AURA project.' });
    return;
  }
  const organizerName = sanitizeText(b.organizerName, 120);
  const organizerEmail = sanitizeText(b.organizerEmail, 160).toLowerCase();
  const organizerDistrict = sanitizeText(b.organizerDistrict, 80) || 'Dhaka';
  const titleEn = sanitizeText(b.titleEn, 160);
  const titleBn = sanitizeText(b.titleBn, 160) || titleEn;
  const storyEn = sanitizeText(b.storyEn, 2000);
  const storyBn = sanitizeText(b.storyBn, 2000) || storyEn;
  const goalBdt = Math.max(5000, Math.round(Number(b.goalBdt) || 0));

  if (organizerName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(organizerEmail)) {
    res.status(400).json({ error: 'Valid organizer name and email address are required.' });
    return;
  }
  if (titleEn.length < 5 || storyEn.length < 20) {
    res.status(400).json({ error: 'Please write a clear title and story (at least 20 characters).' });
    return;
  }
  if (!Boolean(b.consentGiven)) {
    res.status(400).json({ error: 'Moderation and privacy agreement checkbox is required.' });
    return;
  }

  const id = generateSafeId('P2P');
  const slugBase = titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
  const slug = `${slugBase || 'supporter'}-${crypto.randomBytes(2).toString('hex')}`;
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO personal_fundraisers (
      id, slug, project_id, organizer_name, organizer_email, organizer_district,
      title_en, title_bn, story_en, story_bn, goal_bdt, raised_bdt, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'Pending Approval', ?)
  `).run(
    id, slug, projectId, organizerName, encryptSensitiveText(organizerEmail), organizerDistrict,
    titleEn, titleBn, storyEn, storyBn, goalBdt, createdAt,
  );

  res.status(201).json({
    id,
    slug,
    status: 'Pending Approval',
    message: 'Your personal fundraising page has been submitted and is held for administrator moderation before becoming public.',
  });
});

app.post('/api/volunteer-hours', publicWriteLimiter, requireBotCheck, (req, res) => {
  const b = req.body || {};
  if (b.honeypot && String(b.honeypot).trim().length > 0) {
    res.status(400).json({ error: 'Invalid submission.' });
    return;
  }
  const volunteerName = sanitizeText(b.volunteerName, 120);
  const volunteerEmail = sanitizeText(b.volunteerEmail, 160).toLowerCase();
  const projectId = b.projectId ? sanitizeText(b.projectId, 40) : null;
  const district = sanitizeText(b.district, 80) || 'Dhaka';
  const activityTitle = sanitizeText(b.activityTitle, 160);
  const activityDate = sanitizeText(b.activityDate, 20) || new Date().toISOString().slice(0, 10);
  const hours = Number(b.hours);
  const notes = sanitizeText(b.notes, 800);

  if (volunteerName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(volunteerEmail)) {
    res.status(400).json({ error: 'Volunteer name and valid email address are required.' });
    return;
  }
  if (activityTitle.length < 4 || !Number.isFinite(hours) || hours <= 0 || hours > 24) {
    res.status(400).json({ error: 'Activity title and valid hours (0.5 to 24 per log) are required.' });
    return;
  }
  if (!Boolean(b.consentGiven)) {
    res.status(400).json({ error: 'Privacy consent is required to log volunteer hours.' });
    return;
  }

  const id = generateSafeId('VHR');
  const createdAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO volunteer_hours (
      id, volunteer_name, volunteer_email, project_id, district, activity_title,
      activity_date, hours, notes, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
  `).run(id, volunteerName, encryptSensitiveText(volunteerEmail), projectId, district, activityTitle, activityDate, hours, notes, createdAt);

  res.status(201).json({
    id,
    status: 'Pending',
    message: 'Hours logged. Only administrator-approved hours are added to the public Community Hours counter.',
  });
});

app.post('/api/newsletter/subscribe', publicWriteLimiter, requireBotCheck, (req, res) => {
  const b = req.body || {};
  if (b.honeypot && String(b.honeypot).trim().length > 0) {
    res.status(400).json({ error: 'Invalid subscription.' });
    return;
  }
  const email = sanitizeText(b.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!Boolean(b.consentGiven)) {
    res.status(400).json({ error: 'Consent is required to receive monthly updates.' });
    return;
  }

  const consentDate = new Date().toISOString().slice(0, 10);
  const confirmToken = crypto.randomBytes(16).toString('hex');
  const unsubscribeToken = crypto.randomBytes(16).toString('hex');

  const existing = db.prepare('SELECT id, status FROM newsletter_subscribers WHERE email = ?').get(email) as
    | { id: string; status: string }
    | undefined;

  if (!existing) {
    db.prepare(`
      INSERT INTO newsletter_subscribers (id, email, consent_date, status, confirm_token, unsubscribe_token)
      VALUES (?, ?, ?, 'Pending', ?, ?)
    `).run(generateSafeId('SUBS'), email, consentDate, confirmToken, unsubscribeToken);
  } else if (existing.status !== 'Confirmed') {
    db.prepare(`
      UPDATE newsletter_subscribers
      SET consent_date = ?, status = 'Pending', confirm_token = ?, unsubscribed_at = NULL
      WHERE id = ?
    `).run(consentDate, confirmToken, existing.id);
  }

  // Same answer for every address, and no tokens: those may only reach the mailbox owner.
  // shortcut: no mail provider is connected yet, so new sign-ups stay Pending until one sends the confirm link.
  res.status(201).json({
    status: 'Pending',
    message: 'Your request is saved. No digest is sent to this address until its owner confirms by email.',
  });
});

app.get('/api/newsletter/confirm/:token', codeLookupLimiter, (req, res) => {
  const token = sanitizeText(req.params.token, 80);
  const row = db.prepare('SELECT id, email, unsubscribe_token FROM newsletter_subscribers WHERE confirm_token = ?').get(token) as
    | { id: string; email: string; unsubscribe_token: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Confirmation link is invalid or expired.' });
    return;
  }
  const confirmedAt = new Date().toISOString();
  db.prepare("UPDATE newsletter_subscribers SET status = 'Confirmed', confirmed_at = ? WHERE id = ?").run(
    confirmedAt,
    row.id,
  );
  if (req.headers.accept?.includes('application/json')) {
    res.json({ status: 'Confirmed', confirmedAt, unsubscribePath: `/api/newsletter/unsubscribe/${row.unsubscribe_token}` });
    return;
  }
  res.redirect('/?newsletter=confirmed');
});

app.get('/api/newsletter/unsubscribe/:token', codeLookupLimiter, (req, res) => {
  // The address is only kept while subscribed. A second click on the link gets the same answer.
  db.prepare('DELETE FROM newsletter_subscribers WHERE unsubscribe_token = ?').run(sanitizeText(req.params.token, 80));
  if (req.headers.accept?.includes('application/json')) {
    res.json({ status: 'Unsubscribed' });
    return;
  }
  res.redirect('/?newsletter=unsubscribed');
});

app.post('/api/ai/ask', aiPublicLimiter, aiDailyLimiter, requireBotCheck, async (req, res) => {
  const b = req.body || {};
  const question = sanitizeText(b.question, 600);
  const lang = b.lang === 'bn' ? 'bn' : 'en';
  try {
    const result = await answerPublicQuestion(question, lang);
    res.json(result);
  } catch (err) {
    if (err instanceof AiServiceError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Unexpected error in Q&A service.' });
  }
});

// ============================================================
// PUBLIC PARTICIPATION, VERIFICATION & SAFEGUARDING FORMS
// ============================================================

const VALID_FORM_TYPES = new Set([
  'volunteer',
  'professional-volunteer',
  'membership',
  'careers',
  'internship',
  'community',
  'partnership',
  'institutional-funding',
  'media',
  'verification',
  'contact',
]);

app.post('/api/submissions', publicWriteLimiter, requireBotCheck, (req, res) => {
  const body = req.body || {};
  if (body.honeypot && String(body.honeypot).trim().length > 0) {
    res.status(400).json({ error: 'Invalid form submission.' });
    return;
  }

  const formType = sanitizeText(body.formType, 40);
  const fullName = sanitizeText(body.fullName, 120);
  const email = sanitizeText(body.email, 160);
  const organization = sanitizeText(body.organization, 140);
  const district = sanitizeText(body.district, 80);
  const subject = sanitizeText(body.subject, 160);
  const message = sanitizeText(body.message, 3000);
  const consentGiven = Boolean(body.consentGiven);

  if (!VALID_FORM_TYPES.has(formType)) {
    res.status(400).json({ error: 'Unsupported inquiry category.' });
    return;
  }
  if (fullName.length < 2) {
    res.status(400).json({ error: 'Please provide your full name.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (message.length < 10) {
    res.status(400).json({ error: 'Please provide sufficient details (at least 10 characters).' });
    return;
  }
  if (!consentGiven) {
    res.status(400).json({ error: 'Privacy and data processing consent is required before submitting.' });
    return;
  }

  const id = generateSafeId('SUB');
  const trackingCode = `AURA-INQ-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO submissions (
      id, tracking_code, form_type, full_name, email, organization, district, subject, message, consent_given, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, trackingCode, formType, encryptSensitiveText(fullName), encryptSensitiveText(email), organization, district, subject || formType, encryptSensitiveText(message), 1, 'New', createdAt);

  res.status(201).json({
    trackingCode,
    status: 'New',
    createdAt,
  });
});

app.post('/api/safeguarding/report', publicWriteLimiter, requireBotCheck, (req, res) => {
  const body = req.body || {};
  if (body.honeypot && String(body.honeypot).trim().length > 0) {
    res.status(400).json({ error: 'Invalid submission.' });
    return;
  }

  const concernType = sanitizeText(body.concernType, 80);
  const isAnonymous = Boolean(body.isAnonymous);
  const reporterName = isAnonymous ? 'Anonymous' : sanitizeText(body.reporterName, 120);
  const reporterContact = isAnonymous ? 'Not Provided (Anonymous)' : sanitizeText(body.reporterContact, 160);
  const incidentLocation = sanitizeText(body.incidentLocation, 140);
  const incidentDate = sanitizeText(body.incidentDate, 40);
  const description = sanitizeText(body.description, 4000);

  if (!concernType) {
    res.status(400).json({ error: 'Please select a concern category.' });
    return;
  }
  if (description.length < 15) {
    res.status(400).json({ error: 'Please describe the concern with at least 15 characters so our safeguarding desk can review it.' });
    return;
  }
  if (!isAnonymous && reporterName.length < 2) {
    res.status(400).json({ error: 'Please provide your name or select Anonymous Reporting.' });
    return;
  }

  const id = generateSafeId('SGF');
  const referenceCode = `AURA-SAFE-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO safeguarding_reports (
      id, reference_code, concern_type, is_anonymous, reporter_name, reporter_contact,
      incident_location, incident_date, description, status, redacted, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    id,
    referenceCode,
    concernType,
    isAnonymous ? 1 : 0,
    encryptSensitiveText(reporterName),
    encryptSensitiveText(reporterContact),
    encryptSensitiveText(incidentLocation || 'Not specified'),
    encryptSensitiveText(incidentDate || 'Not specified'),
    encryptSensitiveText(description),
    'Received',
    createdAt,
  );

  res.status(201).json({
    referenceCode,
    createdAt,
    message:
      'Your confidential safeguarding report has been logged securely and is restricted strictly to authorized safeguarding leadership.',
  });
});

// ============================================================
// AUTHENTICATION & FIRST-RUN ADMIN CLAIM
// ============================================================

app.get('/api/auth/status', (_req, res) => {
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
  res.json({
    adminConfigured: userCount > 0,
    setupCodeRequired: isProd || Boolean(process.env.ADMIN_PASSCODE),
  });
});

app.post('/api/auth/claim-admin', authLimiter, requireBotCheck, (req, res) => {
  const body = req.body || {};
  const email = sanitizeText(body.email, 160).toLowerCase();
  const fullName = sanitizeText(body.fullName, 120);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid institutional email address.' });
    return;
  }
  if (fullName.length < 2) {
    res.status(400).json({ error: 'Please provide the administrator full name.' });
    return;
  }
  const pwCheck = validateStrongPassword(password);
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.reason });
    return;
  }

  const setupCode = typeof body.setupCode === 'string' ? body.setupCode : '';
  if (process.env.ADMIN_PASSCODE ? !verifyEnvPasscode(setupCode) : isProd) {
    res.status(403).json({
      error: process.env.ADMIN_PASSCODE
        ? 'Setup code is incorrect.'
        : 'Set ADMIN_PASSCODE on the server first, then enter it here as the setup code.',
    });
    return;
  }

  const claimTx = db.transaction(() => {
    const existingCount = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
    if (existingCount > 0) {
      return null;
    }
    const id = generateSafeId('USR');
    const createdAt = new Date().toISOString();
    const passwordHash = hashPassword(password);
    db.prepare(`
      INSERT INTO admin_users (id, email, full_name, role, password_hash, mfa_enabled, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, email, fullName, 'Super Administrator', passwordHash, 1, createdAt);

    writeAuditLog(
      email,
      'Super Administrator',
      'CLAIM_INITIAL_ADMIN',
      'admin_users',
      id,
      'Claimed initial Super Administrator credentials during first-run setup.',
    );

    return {
      id,
      email,
      fullName,
      role: 'Super Administrator' as AdminRole,
      mfaVerified: true,
    };
  });

  const created = claimTx();
  if (!created) {
    res.status(409).json({ error: 'Super Administrator account has already been claimed. Please sign in.' });
    return;
  }

  const token = createSessionToken(created);
  res.status(201).json({ token, user: created });
});

app.post('/api/auth/login', authLimiter, requireBotCheck, (req, res) => {
  const body = req.body || {};
  const email = sanitizeText(body.email, 160).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const lockoutKey = `${email || 'env'}|${req.ip || 'unknown'}`;

  const lockStatus = getLoginLockoutStatus(lockoutKey);
  if (lockStatus.locked) {
    res.status(429).json({
      error: `Account temporarily locked after repeated failed attempts. Try again in ${lockStatus.retryMinutes} minute(s).`,
    });
    return;
  }

  const row = db
    .prepare('SELECT * FROM admin_users WHERE email = ?')
    .get(email) as Record<string, unknown> | undefined;

  if (!verifyPassword(password, String(row?.password_hash ?? UNKNOWN_USER_HASH)) || !row) {
    recordFailedLoginAttempt(lockoutKey);
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  clearFailedLoginAttempts(lockoutKey);

  // Enforce real TOTP 2FA challenge if enabled on this staff account
  if (Boolean(row.totp_enabled) && row.totp_secret) {
    const mfaChallengeToken = createMfaChallengeToken(String(row.id), String(row.email));
    res.json({
      mfaRequired: true,
      mfaChallengeToken,
      email: String(row.email),
    });
    return;
  }

  const user = {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name),
    role: row.role as AdminRole,
    mfaVerified: true,
    totpEnabled: Boolean(row.totp_enabled),
  };
  const token = createSessionToken(user);
  writeAuditLog(user.email, user.role, 'LOGIN', 'session', user.id, 'Administrator signed in.');
  res.json({ token, user });
});

app.post('/api/auth/verify-mfa', authLimiter, (req, res) => {
  const b = req.body || {};
  const mfaChallengeToken = sanitizeText(b.mfaChallengeToken, 500);
  const code = sanitizeText(b.code, 20);
  const parsed = verifyMfaChallengeToken(mfaChallengeToken);
  if (!parsed) {
    res.status(401).json({ error: 'Two-factor challenge expired or invalid. Please sign in again.' });
    return;
  }
  // Not per IP: only someone who knows the password gets here, and they could switch addresses.
  const lockoutKey = `mfa:${parsed.email}`;
  const lockStatus = getLoginLockoutStatus(lockoutKey);
  if (lockStatus.locked) {
    res.status(429).json({
      error: `Too many invalid authenticator codes. Retry in ${lockStatus.retryMinutes} minute(s).`,
    });
    return;
  }

  const row = db
    .prepare('SELECT * FROM admin_users WHERE id = ?')
    .get(parsed.userId) as Record<string, unknown> | undefined;
  if (!row || !row.totp_secret || !Boolean(row.totp_enabled)) {
    res.status(401).json({ error: 'TOTP verification is not configured for this user.' });
    return;
  }
  const secret = decryptSensitiveText(String(row.totp_secret));
  const recoveryCodes = JSON.parse(decryptSensitiveText(row.totp_recovery as string | null) || '[]') as string[];
  const codesLeft = useRecoveryCode(recoveryCodes, code);
  if (!codesLeft && !consumeTotpCode(parsed.userId, secret, code)) {
    recordFailedLoginAttempt(lockoutKey);
    res.status(401).json({ error: 'This code is not valid or was already used. Wait for the next code and try again.' });
    return;
  }
  if (codesLeft) {
    db.prepare('UPDATE admin_users SET totp_recovery = ? WHERE id = ?').run(
      encryptSensitiveText(JSON.stringify(codesLeft)),
      parsed.userId,
    );
  }

  clearFailedLoginAttempts(lockoutKey);
  const user = {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name),
    role: row.role as AdminRole,
    mfaVerified: true,
    totpEnabled: true,
  };
  const token = createSessionToken(user);
  writeAuditLog(user.email, user.role, 'LOGIN_2FA', 'session', user.id, codesLeft ? `Administrator signed in with a recovery code (${codesLeft.length} left).` : 'Administrator verified TOTP 2FA and signed in.');
  res.json({ token, user });
});

app.post('/api/auth/totp/setup', authLimiter, requireAuth, async (req: AuthedRequest, res) => {
  const actor = req.adminUser!;
  if (actor.totpEnabled) {
    res.status(409).json({ error: 'Two-factor authentication is already on. Confirm your password to change the phone.' });
    return;
  }
  const secret = generateTotpSecret();
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(`pending_totp_${actor.id}`, encryptSensitiveText(secret), new Date().toISOString());

  const otpauthUri = buildOtpAuthUri(actor.email, secret, 'AURA Foundation');
  const qrSvg = await QRCode.toString(otpauthUri, {
    type: 'svg',
    margin: 1,
    width: 180,
    color: { dark: '#153B3A', light: '#FFFFFF' },
  });
  res.json({ secret, otpauthUri, qrSvg });
});

app.post('/api/auth/totp/confirm', authLimiter, requireAuth, (req: AuthedRequest, res) => {
  const actor = req.adminUser!;
  const code = sanitizeText(req.body?.code, 20);
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get(`pending_totp_${actor.id}`) as
    | { value_json: string }
    | undefined;
  if (!row) {
    res.status(400).json({ error: 'Start TOTP setup first before verifying a code.' });
    return;
  }
  const secret = decryptSensitiveText(row.value_json);
  if (!consumeTotpCode(actor.id, secret, code)) {
    res.status(400).json({ error: 'The 6-digit code did not match. Check your device time and try again.' });
    return;
  }
  const recoveryCodes = generateRecoveryCodes();
  db.prepare('UPDATE admin_users SET totp_secret = ?, totp_enabled = 1, totp_recovery = ? WHERE id = ?').run(
    encryptSensitiveText(secret),
    encryptSensitiveText(JSON.stringify(recoveryCodes)),
    actor.id,
  );
  db.prepare('DELETE FROM settings WHERE key = ?').run(`pending_totp_${actor.id}`);
  deleteUserSessions(actor.id, req.authToken);
  writeAuditLog(actor.email, actor.role, 'ENABLE_TOTP_2FA', 'admin_users', actor.id, 'Enabled Authenticator App (TOTP) 2FA.');
  res.json({ ok: true, totpEnabled: true, recoveryCodes });
});

app.post('/api/auth/totp/disable', authLimiter, requireAuth, (req: AuthedRequest, res) => {
  const actor = req.adminUser!;
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const row = db.prepare('SELECT password_hash FROM admin_users WHERE id = ?').get(actor.id) as
    | { password_hash: string }
    | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(403).json({ error: 'Current password is incorrect.' });
    return;
  }
  resetTwoFactor(actor.id);
  deleteUserSessions(actor.id, req.authToken);
  writeAuditLog(actor.email, actor.role, 'DISABLE_TOTP_2FA', 'admin_users', actor.id, 'Removed the authenticator app to set up a new one.');
  res.json({ ok: true, totpEnabled: false });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.authToken) {
    revokeSessionToken(req.authToken);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.adminUser });
});

app.post('/api/auth/change-password', authLimiter, requireAuth, (req: AuthedRequest, res) => {
  const b = req.body || {};
  const currentPassword = typeof b.currentPassword === 'string' ? b.currentPassword : '';
  const newPassword = typeof b.newPassword === 'string' ? b.newPassword : '';
  const pwCheck = validateStrongPassword(newPassword);
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.reason });
    return;
  }

  const actor = req.adminUser!;
  const row = db
    .prepare('SELECT id, password_hash FROM admin_users WHERE id = ?')
    .get(actor.id) as { id: string; password_hash: string } | undefined;

  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    res.status(403).json({ error: 'Current password is incorrect.' });
    return;
  }

  db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), row.id);
  deleteUserSessions(row.id, req.authToken);
  writeAuditLog(actor.email, actor.role, 'CHANGE_PASSWORD', 'admin_users', row.id, 'Administrator updated their own password.');
  res.json({ ok: true, message: 'Password updated successfully.' });
});

// ============================================================
// ADMIN CONTROL PANEL APIs (RBAC & Audit Logged)
// ============================================================

app.get('/api/admin/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const role = req.adminUser!.role;
  const can = (module: Parameters<typeof canAccessAdminModule>[1]) => canAccessAdminModule(role, module);
  const payload: Record<string, unknown> = {
    user: req.adminUser,
    popup: getProgramPopup(),
    slides: listHeroSlides(),
    projects: listProjects(),
    updates: listProjectUpdates(),
    campaigns: listCampaigns(false),
    indicators: listImpactIndicators(),
    documents: listDocuments(can('documents')),
    policies: listPolicies(),
    news: listNews(false),
    partners: listPartners(!can('governance')),
    gallery: listGalleryPhotos(),
    videos: listGalleryVideos(),
    legal: getLegalProfile(),
    funding: can('funding') ? listFundingOpportunities() : [],
    submissions: can('submissions') ? listSubmissions() : [],
    financial: computeFinancialTransparency(),
    exchangeRates: getExchangeRates(),
    unitCosts: listProjectUnitCosts(false),
    matchingPledges: listMatchingPledges(),
    fundraisers: listPersonalFundraisers(!can('fundraisers')),
    volunteerHours: can('volunteers') ? listVolunteerHours(false, true) : [],
    fieldDiaries: listFieldDiaries(false),
    newsletterIssues: can('newsletter') ? listNewsletterIssues() : [],
    temporaryStorage,
    aiBudget: {
      spentUsd: getMonthlyAiSpentUsd(),
      capUsd: getMonthlyCostCapUsd(),
    },
  };

  if (canAccessAdminModule(role, 'community-voice')) {
    payload.communityVerifications = listCommunityVerifications(false);
  }
  if (canAccessAdminModule(role, 'newsletter')) {
    payload.newsletterSubscribers = listNewsletterSubscribers();
  }
  if (canAccessAdminModule(role, 'media')) {
    const allUploads = listUploadedFiles();
    payload.uploads =
      role === 'Volunteer/Contributor'
        ? allUploads.filter((u) => u.uploadedBy.toLowerCase() === req.adminUser!.email.toLowerCase())
        : allUploads;
  }
  if (role === 'Super Administrator' || role === 'Executive/Approver' || role === 'Finance Officer') {
    payload.donations = listDonations();
  }
  if (role === 'Super Administrator' || role === 'Executive/Approver') {
    payload.safeguarding = listSafeguardingReports();
    payload.auditLogs = listAuditLogs(100);
    payload.auditIntegrity = verifyAuditLogChain();
  }
  if (role === 'Super Administrator') {
    payload.users = listAdminUsers();
    payload.backups = getBackupStatus();
  }

  res.json(payload);
});

// --- Startup Program & New Event Highlight Popup ---
app.put('/api/admin/popup', requireAuth, requireModulePermission('popup'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const current = getProgramPopup();
  const imageUrl = sanitizeText(b.imageUrl, 300) || current.imageUrl;
  const primaryCtaHref = sanitizeText(b.primaryCtaHref, 200) || '/projects';
  const secondaryCtaHref = sanitizeText(b.secondaryCtaHref, 200) || '/donate';
  const eventCtaHref = sanitizeText(b.eventCtaHref, 200) || '/get-involved#forms';

  if (
    !isSafeUrl(imageUrl) ||
    !isSafeUrl(primaryCtaHref) ||
    !isSafeUrl(secondaryCtaHref) ||
    !isSafeUrl(eventCtaHref)
  ) {
    res.status(400).json({ error: 'Invalid URL in popup configuration.' });
    return;
  }

  const saved = saveProgramPopup({
    enabled: b.enabled === undefined ? current.enabled : Boolean(b.enabled),
    badgeEn: sanitizeText(b.badgeEn, 80) || current.badgeEn,
    badgeBn: sanitizeText(b.badgeBn, 80) || current.badgeBn,
    titleEn: sanitizeText(b.titleEn, 180) || current.titleEn,
    titleBn: sanitizeText(b.titleBn, 180) || current.titleBn,
    programPeriod: sanitizeText(b.programPeriod, 120),
    descriptionEn: sanitizeText(b.descriptionEn, 600),
    descriptionBn: sanitizeText(b.descriptionBn, 600),
    imageUrl,
    projectId: sanitizeText(b.projectId, 60),
    primaryCtaLabelEn: sanitizeText(b.primaryCtaLabelEn, 60) || 'See Program',
    primaryCtaLabelBn: sanitizeText(b.primaryCtaLabelBn, 60) || 'কর্মসূচি দেখুন',
    primaryCtaHref,
    secondaryCtaLabelEn: sanitizeText(b.secondaryCtaLabelEn, 60) || 'Support Program',
    secondaryCtaLabelBn: sanitizeText(b.secondaryCtaLabelBn, 60) || 'সহায়তা করুন',
    secondaryCtaHref,
    eventEnabled: b.eventEnabled === undefined ? Boolean(current.eventEnabled) : Boolean(b.eventEnabled),
    defaultSegment: b.defaultSegment === 'program' ? 'program' : 'event',
    eventBadgeEn: sanitizeText(b.eventBadgeEn, 80),
    eventBadgeBn: sanitizeText(b.eventBadgeBn, 80),
    eventTitleEn: sanitizeText(b.eventTitleEn, 180),
    eventTitleBn: sanitizeText(b.eventTitleBn, 180),
    eventDate: sanitizeText(b.eventDate, 80),
    eventTime: sanitizeText(b.eventTime, 80),
    eventVenueEn: sanitizeText(b.eventVenueEn, 160),
    eventVenueBn: sanitizeText(b.eventVenueBn, 160),
    eventSummaryEn: sanitizeText(b.eventSummaryEn, 600),
    eventSummaryBn: sanitizeText(b.eventSummaryBn, 600),
    eventCtaLabelEn: sanitizeText(b.eventCtaLabelEn, 60) || 'Register to Attend',
    eventCtaLabelBn: sanitizeText(b.eventCtaLabelBn, 60) || 'ইভেন্টে নিবন্ধন করুন',
    eventCtaHref,
    updatedAt: new Date().toISOString().slice(0, 10),
  });

  writeAuditLog(
    req.adminUser!.email,
    req.adminUser!.role,
    'UPDATE_PROGRAM_POPUP',
    'settings',
    'program_popup',
    `Updated startup popup (${saved.enabled ? 'Enabled' : 'Disabled'} · Event ${saved.eventEnabled ? 'On' : 'Off'}): ${saved.titleEn}`,
  );
  res.json({ popup: saved });
});

// --- Media & PDF Upload / Delete Library (Scoped Least Privilege) ---
app.get('/api/admin/uploads', requireAuth, requireModulePermission('media'), (req: AuthedRequest, res) => {
  const allUploads = listUploadedFiles();
  const visible =
    req.adminUser!.role === 'Volunteer/Contributor'
      ? allUploads.filter((u) => u.uploadedBy.toLowerCase() === req.adminUser!.email.toLowerCase())
      : allUploads;
  res.json({ uploads: visible });
});

app.post(
  '/api/admin/upload',
  requireAuth,
  requireModulePermission('media'),
  asyncRoute(async (req, res) => {
    const b = req.body || {};
    const originalName = sanitizeText(b.originalName, 180);
    const kind = b.kind === 'pdf' ? 'pdf' : 'image';
    const base64Data = typeof b.dataBase64 === 'string' ? b.dataBase64.trim() : '';

    if (!originalName || !base64Data) {
      res.status(400).json({ error: 'File name and file contents are required.' });
      return;
    }

    const cleanedBase64 = base64Data.replace(/^data:[^;]+;base64,/i, '');
    const buf = Buffer.from(cleanedBase64, 'base64');
    const metaCheck = validateUploadMeta(originalName, kind, buf.length, 10 * 1024 * 1024);
    if (!metaCheck.valid || !metaCheck.ext) {
      res.status(400).json({ error: metaCheck.error || 'Unsupported file format or size.' });
      return;
    }

    const magic = detectUploadMagicType(buf, metaCheck.ext);
    if (!magic.valid || !magic.mimeType) {
      res.status(400).json({ error: 'Uploaded file contents do not match a valid image or PDF document.' });
      return;
    }

    const id = generateSafeId(kind === 'pdf' ? 'PDF' : 'IMG');
    const finalExt = magic.ext || metaCheck.ext;
    const safeFileName = `${kind === 'pdf' ? 'doc' : 'img'}-${crypto.randomBytes(8).toString('hex')}.${finalExt}`;
    await saveUploadFile(safeFileName, buf);
    const url = `/uploads/${safeFileName}`;
    const item = {
      id,
      fileName: safeFileName,
      originalName,
      fileType: kind as 'image' | 'pdf',
      mimeType: magic.mimeType,
      sizeBytes: buf.length,
      url,
      uploadedBy: req.adminUser!.email,
      createdAt: new Date().toISOString(),
    };
    insertUploadedFile(item);
    writeAuditLog(
      req.adminUser!.email,
      req.adminUser!.role,
      'UPLOAD_FILE',
      'uploaded_files',
      id,
      `Uploaded ${kind.toUpperCase()} (${originalName}) -> ${url}`,
    );
    const allUploads = listUploadedFiles();
    const visible =
      req.adminUser!.role === 'Volunteer/Contributor'
        ? allUploads.filter((u) => u.uploadedBy.toLowerCase() === req.adminUser!.email.toLowerCase())
        : allUploads;
    res.status(201).json({ file: item, uploads: visible });
  }),
);

app.patch('/api/admin/uploads/:id', requireAuth, requireModulePermission('media'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const existing = getUploadedFileById(id);
  if (!existing) {
    res.status(404).json({ error: 'File record not found.' });
    return;
  }
  if (!canModifyUploadedFile(req.adminUser!.role, existing.uploadedBy, req.adminUser!.email)) {
    res.status(403).json({ error: 'Contributors may only rename files they uploaded themselves.' });
    return;
  }
  const originalName = sanitizeText(req.body?.originalName, 180);
  if (!originalName) {
    res.status(400).json({ error: 'File label cannot be empty.' });
    return;
  }
  updateUploadedFileName(id, originalName);
  writeAuditLog(
    req.adminUser!.email,
    req.adminUser!.role,
    'RENAME_FILE',
    'uploaded_files',
    id,
    `Renamed uploaded file ${existing.originalName} -> ${originalName}`,
  );
  const allUploads = listUploadedFiles();
  const visible =
    req.adminUser!.role === 'Volunteer/Contributor'
      ? allUploads.filter((u) => u.uploadedBy.toLowerCase() === req.adminUser!.email.toLowerCase())
      : allUploads;
  res.json({ uploads: visible });
});

app.delete('/api/admin/uploads/:id', requireAuth, requireModulePermission('media'), asyncRoute(async (req, res) => {
  const id = sanitizeText(req.params.id, 60);
  const existing = getUploadedFileById(id);
  if (!existing) {
    res.status(404).json({ error: 'File record not found.' });
    return;
  }
  if (!canModifyUploadedFile(req.adminUser!.role, existing.uploadedBy, req.adminUser!.email)) {
    res.status(403).json({ error: 'Contributors may only delete files they uploaded themselves.' });
    return;
  }
  await deleteUploadFile(existing.fileName);
  deleteUploadedFileRecord(id);
  writeAuditLog(
    req.adminUser!.email,
    req.adminUser!.role,
    'DELETE_FILE',
    'uploaded_files',
    id,
    `Deleted uploaded file ${existing.originalName} (${existing.fileName})`,
  );
  const allUploads = listUploadedFiles();
  const visible =
    req.adminUser!.role === 'Volunteer/Contributor'
      ? allUploads.filter((u) => u.uploadedBy.toLowerCase() === req.adminUser!.email.toLowerCase())
      : allUploads;
  res.json({ uploads: visible });
}));

// --- Hero Slider CMS ---
app.post('/api/admin/hero-slides', requireAuth, requireModulePermission('hero'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const id = sanitizeText(b.id, 60) || generateSafeId('SLD');
  const primaryHref = sanitizeText(b.primaryCtaHref, 200) || '/projects';
  const secondaryHref = sanitizeText(b.secondaryCtaHref, 200) || '/donate';
  const imageUrl = sanitizeText(b.imageUrl, 300) || '/src/assets/images/hero_community_education_1795800126023.jpg';

  if (!isSafeUrl(primaryHref) || !isSafeUrl(secondaryHref) || !isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Unsafe URL protocol detected.' });
    return;
  }
  const status = sanitizeText(b.status, 30) || 'Published';
  const consentRecorded = b.consentRecorded === undefined ? true : Boolean(b.consentRecorded);
  const isIllustration = Boolean(b.isIllustration);
  if (status === 'Published' && !canPublishPhotoRecord({ imageUrl, consentRecorded, isIllustration })) {
    res.status(400).json({ error: 'Photo Policy: check "Consent recorded" or mark image as "Illustration" before publishing.' });
    return;
  }

  db.prepare(`
    INSERT INTO hero_slides (
      id, heading_en, heading_bn, description_en, description_bn,
      image_url, photo_place, photo_date, consent_recorded, is_illustration,
      image_position, primary_cta_label_en, primary_cta_label_bn, primary_cta_href,
      secondary_cta_label_en, secondary_cta_label_bn, secondary_cta_href,
      text_alignment, overlay_intensity, status, display_order, start_date, end_date, theme
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      heading_en = excluded.heading_en,
      heading_bn = excluded.heading_bn,
      description_en = excluded.description_en,
      description_bn = excluded.description_bn,
      image_url = excluded.image_url,
      photo_place = excluded.photo_place,
      photo_date = excluded.photo_date,
      consent_recorded = excluded.consent_recorded,
      is_illustration = excluded.is_illustration,
      image_position = excluded.image_position,
      primary_cta_label_en = excluded.primary_cta_label_en,
      primary_cta_label_bn = excluded.primary_cta_label_bn,
      primary_cta_href = excluded.primary_cta_href,
      secondary_cta_label_en = excluded.secondary_cta_label_en,
      secondary_cta_label_bn = excluded.secondary_cta_label_bn,
      secondary_cta_href = excluded.secondary_cta_href,
      text_alignment = excluded.text_alignment,
      overlay_intensity = excluded.overlay_intensity,
      status = excluded.status,
      display_order = excluded.display_order,
      start_date = excluded.start_date,
      end_date = excluded.end_date,
      theme = excluded.theme
  `).run(
    id,
    sanitizeText(b.headingEn, 180) || 'AURA Foundation',
    sanitizeText(b.headingBn, 180) || 'অরা ফাউন্ডেশন',
    sanitizeText(b.descriptionEn, 400),
    sanitizeText(b.descriptionBn, 400),
    imageUrl,
    sanitizeText(b.photoPlace, 120),
    sanitizeText(b.photoDate, 40),
    consentRecorded ? 1 : 0,
    isIllustration ? 1 : 0,
    ['center', 'top', 'bottom'].includes(b.imagePosition) ? b.imagePosition : 'center',
    sanitizeText(b.primaryCtaLabelEn, 60) || 'Learn More',
    sanitizeText(b.primaryCtaLabelBn, 60) || 'আরও জানুন',
    primaryHref,
    sanitizeText(b.secondaryCtaLabelEn, 60) || 'Donate',
    sanitizeText(b.secondaryCtaLabelBn, 60) || 'দান করুন',
    secondaryHref,
    b.textAlignment === 'center' ? 'center' : 'left',
    Math.min(0.85, Math.max(0.35, Number(b.overlayIntensity) || 0.6)),
    status,
    Number(b.displayOrder) || 1,
    sanitizeText(b.startDate, 20),
    sanitizeText(b.endDate, 20),
    sanitizeText(b.theme, 80),
  );

  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_HERO_SLIDE', 'hero_slides', id, `Saved hero slide ${id}`);
  res.json({ slides: listHeroSlides() });
});

app.delete('/api/admin/hero-slides/:id', requireAuth, requireModulePermission('hero'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM hero_slides WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_HERO_SLIDE', 'hero_slides', id, `Deleted hero slide ${id}`);
  res.json({ slides: listHeroSlides() });
});

// --- Projects & 8-Point Project Updates ---
app.post('/api/admin/projects', requireAuth, requireModulePermission('projects'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const projectId = sanitizeText(b.projectId, 40).toUpperCase();
  if (!/^AURA-[A-Z]{2,5}-\d{4}-\d{3}$/.test(projectId)) {
    res.status(400).json({ error: 'Project ID must follow format AURA-XXX-YYYY-NNN (e.g. AURA-EDU-2027-005).' });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  const activities = Array.isArray(b.activities) ? b.activities : [];
  const objectives = Array.isArray(b.objectives) ? b.objectives : [];
  const imageUrl = sanitizeText(b.imageUrl, 300) || '/src/assets/images/hero_community_education_1795800126023.jpg';
  if (!isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }
  const consentRecorded = b.consentRecorded === undefined ? true : Boolean(b.consentRecorded);
  const isIllustration = Boolean(b.isIllustration);
  if (!canPublishPhotoRecord({ imageUrl, consentRecorded, isIllustration })) {
    res.status(400).json({ error: 'Photo Policy: confirm "Consent recorded" or mark image as "Illustration" before publishing.' });
    return;
  }

  db.prepare(`
    INSERT INTO projects (
      project_id, title_en, title_bn, program_area, status, featured, location, district,
      start_date, end_date, short_description_en, short_description_bn, problem_statement,
      objectives_json, target_beneficiaries, project_manager, implementing_partners,
      funding_sources, approved_budget_bdt, funding_received_bdt, funding_committed_bdt,
      funding_transferred_bdt, expenditure_bdt, activities_json, evaluation_results,
      image_url, photo_place, photo_date, consent_recorded, is_illustration,
      last_updated, accepts_donations, zakat_eligible
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(project_id) DO UPDATE SET
      title_en = excluded.title_en,
      title_bn = excluded.title_bn,
      program_area = excluded.program_area,
      status = excluded.status,
      featured = excluded.featured,
      location = excluded.location,
      district = excluded.district,
      start_date = excluded.start_date,
      end_date = excluded.end_date,
      short_description_en = excluded.short_description_en,
      short_description_bn = excluded.short_description_bn,
      problem_statement = excluded.problem_statement,
      objectives_json = excluded.objectives_json,
      target_beneficiaries = excluded.target_beneficiaries,
      project_manager = excluded.project_manager,
      implementing_partners = excluded.implementing_partners,
      funding_sources = excluded.funding_sources,
      approved_budget_bdt = excluded.approved_budget_bdt,
      funding_received_bdt = excluded.funding_received_bdt,
      funding_committed_bdt = excluded.funding_committed_bdt,
      funding_transferred_bdt = excluded.funding_transferred_bdt,
      expenditure_bdt = excluded.expenditure_bdt,
      activities_json = excluded.activities_json,
      evaluation_results = excluded.evaluation_results,
      image_url = excluded.image_url,
      photo_place = excluded.photo_place,
      photo_date = excluded.photo_date,
      consent_recorded = excluded.consent_recorded,
      is_illustration = excluded.is_illustration,
      last_updated = excluded.last_updated,
      accepts_donations = excluded.accepts_donations,
      zakat_eligible = excluded.zakat_eligible
  `).run(
    projectId,
    sanitizeText(b.titleEn, 180) || projectId,
    sanitizeText(b.titleBn, 180) || sanitizeText(b.titleEn, 180),
    sanitizeText(b.programArea, 100) || 'Education, Literacy & Knowledge',
    sanitizeText(b.status, 30) || 'Planned',
    b.featured ? 1 : 0,
    sanitizeText(b.location, 120) || 'Bangladesh',
    sanitizeText(b.district, 80) || 'Dhaka',
    sanitizeText(b.startDate, 20) || today,
    sanitizeText(b.endDate, 20) || '2027-12-31',
    sanitizeText(b.shortDescriptionEn, 500),
    sanitizeText(b.shortDescriptionBn, 500),
    sanitizeText(b.problemStatement, 1500),
    JSON.stringify(objectives),
    sanitizeText(b.targetBeneficiaries, 400),
    sanitizeText(b.projectManager, 140) || 'Program Desk',
    sanitizeText(b.implementingPartners, 200) || 'Pending formal MOU',
    sanitizeText(b.fundingSources, 200) || 'Community & Institutional Grants',
    Math.max(0, Number(b.approvedBudgetBdt) || 0),
    Math.max(0, Number(b.fundingReceivedBdt) || 0),
    Math.max(0, Number(b.fundingCommittedBdt) || 0),
    Math.max(0, Number(b.fundingTransferredBdt) || 0),
    Math.max(0, Number(b.expenditureBdt) || 0),
    JSON.stringify(activities),
    sanitizeText(b.evaluationResults, 1000) || 'Evaluation pending',
    imageUrl,
    sanitizeText(b.photoPlace, 120),
    sanitizeText(b.photoDate, 40),
    consentRecorded ? 1 : 0,
    isIllustration ? 1 : 0,
    today,
    b.acceptsDonations === false ? 0 : 1,
    b.zakatEligible === false ? 0 : 1,
  );

  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_PROJECT', 'projects', projectId, `Saved project ${projectId}`);
  res.json({ projects: listProjects() });
});

app.delete('/api/admin/projects/:projectId', requireAuth, requireModulePermission('projects'), (req: AuthedRequest, res) => {
  const projectId = sanitizeText(req.params.projectId, 40).toUpperCase();
  if (!getProjectById(projectId)) {
    res.status(404).json({ error: 'Project ID not found.' });
    return;
  }
  db.prepare('DELETE FROM projects WHERE project_id = ?').run(projectId);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_PROJECT', 'projects', projectId, `Deleted project ${projectId}`);
  res.json({ projects: listProjects() });
});

app.post('/api/admin/project-updates', requireAuth, requireModulePermission('projects'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const projectId = sanitizeText(b.projectId, 40);
  if (!getProjectById(projectId)) {
    res.status(404).json({ error: 'Project ID not found.' });
    return;
  }
  const title = sanitizeText(b.title, 180);
  const whatHappened = sanitizeText(b.whatHappened, 1500);
  if (!title || !whatHappened) {
    res.status(400).json({ error: 'Update title and "What happened" description are required.' });
    return;
  }
  const imageUrl = sanitizeText(b.imageUrl, 300);
  if (imageUrl && !isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('UPD');
  const today = new Date().toISOString().slice(0, 10);

  db.prepare(`
    INSERT INTO project_updates (
      id, project_id, published_at, title, what_happened, where_happened,
      who_participated, objective, achieved, evidence, next_steps, author_name, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      project_id = excluded.project_id,
      title = excluded.title,
      what_happened = excluded.what_happened,
      where_happened = excluded.where_happened,
      who_participated = excluded.who_participated,
      objective = excluded.objective,
      achieved = excluded.achieved,
      evidence = excluded.evidence,
      next_steps = excluded.next_steps,
      image_url = excluded.image_url
  `).run(
    id,
    projectId,
    sanitizeText(b.publishedAt, 20) || today,
    title,
    whatHappened,
    sanitizeText(b.whereHappened, 200) || 'Bangladesh',
    sanitizeText(b.whoParticipated, 300) || 'Community members & project volunteers',
    sanitizeText(b.objective, 500),
    sanitizeText(b.achieved, 500),
    sanitizeText(b.evidence, 500),
    sanitizeText(b.nextSteps, 500),
    req.adminUser!.fullName,
    imageUrl || null,
  );

  db.prepare('UPDATE projects SET last_updated = ? WHERE project_id = ?').run(today, projectId);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_PROJECT_UPDATE', 'project_updates', id, `Saved update for ${projectId}: ${title}`);
  res.status(201).json({ updates: listProjectUpdates() });
});

app.delete('/api/admin/project-updates/:id', requireAuth, requireModulePermission('projects'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM project_updates WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_PROJECT_UPDATE', 'project_updates', id, `Deleted project update ${id}`);
  res.json({ updates: listProjectUpdates() });
});

// --- Campaigns CRUD ---
app.post('/api/admin/campaigns', requireAuth, requireModulePermission('campaigns'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const titleEn = sanitizeText(b.titleEn, 180);
  const projectId = sanitizeText(b.projectId, 40);
  if (!titleEn || !projectId) {
    res.status(400).json({ error: 'Campaign title and linked project ID are required.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('CMP');
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO campaigns (
      id, title_en, title_bn, project_id, objective_en, objective_bn,
      funding_target_bdt, funds_received_bdt, funds_allocated_bdt, funds_utilized_bdt,
      deadline, is_priority, status, last_financial_update
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title_en = excluded.title_en,
      title_bn = excluded.title_bn,
      project_id = excluded.project_id,
      objective_en = excluded.objective_en,
      objective_bn = excluded.objective_bn,
      funding_target_bdt = excluded.funding_target_bdt,
      funds_received_bdt = excluded.funds_received_bdt,
      funds_allocated_bdt = excluded.funds_allocated_bdt,
      funds_utilized_bdt = excluded.funds_utilized_bdt,
      deadline = excluded.deadline,
      is_priority = excluded.is_priority,
      status = excluded.status,
      last_financial_update = excluded.last_financial_update
  `).run(
    id,
    titleEn,
    sanitizeText(b.titleBn, 180) || titleEn,
    projectId,
    sanitizeText(b.objectiveEn, 600),
    sanitizeText(b.objectiveBn, 600),
    Math.max(0, Number(b.fundingTargetBdt) || 0),
    Math.max(0, Number(b.fundsReceivedBdt) || 0),
    Math.max(0, Number(b.fundsAllocatedBdt) || 0),
    Math.max(0, Number(b.fundsUtilizedBdt) || 0),
    sanitizeText(b.deadline, 20) || '2027-12-31',
    b.isPriority ? 1 : 0,
    sanitizeText(b.status, 30) || 'Published',
    today,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_CAMPAIGN', 'campaigns', id, `Saved campaign: ${titleEn}`);
  res.json({ campaigns: listCampaigns(false) });
});

app.delete('/api/admin/campaigns/:id', requireAuth, requireModulePermission('campaigns'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_CAMPAIGN', 'campaigns', id, `Deleted campaign ${id}`);
  res.json({ campaigns: listCampaigns(false) });
});

// --- Impact & M&E Indicators CRUD ---
app.post('/api/admin/indicators', requireAuth, requireModulePermission('impact'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = sanitizeText(b.title, 200);
  if (!title) {
    res.status(400).json({ error: 'Indicator title is required.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('IND');
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO impact_indicators (
      id, program_area, project_id, district, reporting_year, beneficiary_group,
      indicator_type, title, definition, unit, baseline, target, actual_result,
      reporting_period, data_source, verification_method, verification_status,
      responsible_officer, last_updated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      program_area = excluded.program_area,
      project_id = excluded.project_id,
      district = excluded.district,
      reporting_year = excluded.reporting_year,
      beneficiary_group = excluded.beneficiary_group,
      indicator_type = excluded.indicator_type,
      title = excluded.title,
      definition = excluded.definition,
      unit = excluded.unit,
      baseline = excluded.baseline,
      target = excluded.target,
      actual_result = excluded.actual_result,
      reporting_period = excluded.reporting_period,
      data_source = excluded.data_source,
      verification_method = excluded.verification_method,
      verification_status = excluded.verification_status,
      responsible_officer = excluded.responsible_officer,
      last_updated = excluded.last_updated
  `).run(
    id,
    sanitizeText(b.programArea, 120) || 'Education, Literacy & Knowledge',
    sanitizeText(b.projectId, 40) || 'AURA-EDU-2027-001',
    sanitizeText(b.district, 80) || 'Dhaka',
    sanitizeText(b.reportingYear, 20) || '2027',
    sanitizeText(b.beneficiaryGroup, 140) || 'Community beneficiaries',
    b.indicatorType === 'Outcome' ? 'Outcome' : 'Output',
    title,
    sanitizeText(b.definition, 600),
    sanitizeText(b.unit, 60) || 'Count',
    sanitizeText(b.baseline, 80) || '0',
    sanitizeText(b.target, 80) || 'TBD',
    sanitizeText(b.actualResult, 120) || 'Reporting in progress',
    sanitizeText(b.reportingPeriod, 60) || 'FY 2026–2027',
    sanitizeText(b.dataSource, 180) || 'Project Register',
    sanitizeText(b.verificationMethod, 180) || 'Internal M&E Audit',
    ['Verified', 'Reporting in progress', 'Baseline pending'].includes(b.verificationStatus)
      ? b.verificationStatus
      : 'Reporting in progress',
    sanitizeText(b.responsibleOfficer, 120) || req.adminUser!.fullName,
    today,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_INDICATOR', 'impact_indicators', id, `Saved M&E indicator: ${title}`);
  res.json({ indicators: listImpactIndicators() });
});

app.delete('/api/admin/indicators/:id', requireAuth, requireModulePermission('impact'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM impact_indicators WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_INDICATOR', 'impact_indicators', id, `Deleted M&E indicator ${id}`);
  res.json({ indicators: listImpactIndicators() });
});

// --- Documents & PDF Library CRUD ---
app.post('/api/admin/documents', requireAuth, requireModulePermission('documents'), asyncRoute(async (req, res) => {
  const b = req.body || {};
  const title = sanitizeText(b.title, 200);
  if (!title) {
    res.status(400).json({ error: 'Document title is required.' });
    return;
  }
  const fileUrl = sanitizeText(b.fileUrl, 300);
  if (fileUrl && !isSafeUrl(fileUrl)) {
    res.status(400).json({ error: 'Invalid document file URL.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('DOC');
  const today = new Date().toISOString().slice(0, 10);
  let docSha256 = sanitizeText(b.sha256, 64);
  if (fileUrl.startsWith('/uploads/')) {
    const fileOnly = path.basename(fileUrl);
    const bytes = await readUploadFile(fileOnly);
    if (bytes) {
      docSha256 = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 24).toUpperCase();
    }
  } else if (!docSha256) {
    docSha256 = crypto.createHash('sha256').update(`${id}|${title}|${today}`).digest('hex').slice(0, 16).toUpperCase();
  }
  db.prepare(`
    INSERT INTO documents (
      id, title, category, publication_date, reporting_period, version,
      file_size, language, status, summary, file_name, file_url, confidential, project_id, sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      category = excluded.category,
      publication_date = excluded.publication_date,
      reporting_period = excluded.reporting_period,
      version = excluded.version,
      file_size = excluded.file_size,
      language = excluded.language,
      status = excluded.status,
      summary = excluded.summary,
      file_name = excluded.file_name,
      file_url = excluded.file_url,
      confidential = excluded.confidential,
      project_id = excluded.project_id,
      sha256 = excluded.sha256
  `).run(
    id,
    title,
    sanitizeText(b.category, 80) || 'Organizational Profile',
    sanitizeText(b.publicationDate, 20) || today,
    sanitizeText(b.reportingPeriod, 60) || 'FY 2026–2027',
    sanitizeText(b.version, 30) || 'v1.0',
    sanitizeText(b.fileSize, 40) || 'Web Brief',
    ['English', 'Bangla', 'Bilingual'].includes(b.language) ? b.language : 'Bilingual',
    sanitizeText(b.status, 30) || 'Published',
    sanitizeText(b.summary, 1500),
    sanitizeText(b.fileName, 180) || `${id.toLowerCase()}.pdf`,
    fileUrl || null,
    b.confidential ? 1 : 0,
    b.projectId ? sanitizeText(b.projectId, 40) : null,
    docSha256,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_DOCUMENT', 'documents', id, `Saved document: ${title}`);
  res.json({ documents: listDocuments(true) });
}));

app.delete('/api/admin/documents/:id', requireAuth, requireModulePermission('documents'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_DOCUMENT', 'documents', id, `Deleted document ${id}`);
  res.json({ documents: listDocuments(true) });
});

// --- Donations Admin Update & Delete ---
app.patch('/api/admin/donations/:id', requireAuth, requireModulePermission('donations'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const row = db.prepare('SELECT * FROM donations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Donation record not found.' });
    return;
  }

  const b = req.body || {};
  const nextStatus = b.status !== undefined ? sanitizeText(b.status, 30) : String(row.status);
  if (!['pending', 'verified', 'failed', 'refunded'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid donation status.' });
    return;
  }

  const prevStatus = String(row.status);
  const nextAmountBdt = b.amountBdt !== undefined ? Math.max(0, Math.round(Number(b.amountBdt) || 0)) : Number(row.amount_bdt) || 0;
  const rawDonorName =
    b.donorName !== undefined
      ? sanitizeText(b.donorName, 140) || decryptSensitiveText(String(row.donor_name))
      : decryptSensitiveText(String(row.donor_name));
  // Unchanged names keep their stored ciphertext, so an unreadable record is never overwritten by its placeholder.
  const nextDonorName =
    rawDonorName === decryptSensitiveText(String(row.donor_name)) ? String(row.donor_name) : encryptSensitiveText(rawDonorName);
  const nextAllocationType =
    b.allocationType === 'project' || b.allocationType === 'general'
      ? b.allocationType
      : (String(row.allocation_type) as 'project' | 'general');
  const nextProjectId =
    nextAllocationType === 'general'
      ? null
      : b.projectId !== undefined
        ? (sanitizeText(b.projectId, 40) || null)
        : (row.project_id ? String(row.project_id) : null);

  if (nextProjectId && !getProjectById(nextProjectId)) {
    res.status(400).json({ error: 'Selected project ID was not found.' });
    return;
  }

  const verifiedAt = nextStatus === 'verified' ? String(row.verified_at || new Date().toISOString()) : null;

  const updateTx = db.transaction(() => {
    db.prepare(
      'UPDATE donations SET status = ?, verified_at = ?, donor_name = ?, amount_bdt = ?, allocation_type = ?, project_id = ? WHERE id = ?',
    ).run(nextStatus, verifiedAt, nextDonorName, nextAmountBdt, nextAllocationType, nextProjectId, id);

    if (prevStatus === 'verified') applyDonationToTotals(row, -1);
    if (nextStatus === 'verified') {
      applyDonationToTotals({ ...row, amount_bdt: nextAmountBdt, project_id: nextProjectId }, 1);
    }
  });

  updateTx();
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'UPDATE_DONATION', 'donations', id, `Updated donation ${row.reference_code} (${prevStatus} -> ${nextStatus}, BDT ${nextAmountBdt})`);
  res.json({ donations: listDonations() });
});

app.delete('/api/admin/donations/:id', requireAuth, requireModulePermission('donations'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const row = db.prepare('SELECT * FROM donations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Donation record not found.' });
    return;
  }
  const delTx = db.transaction(() => {
    if (String(row.status) === 'verified') applyDonationToTotals(row, -1);
    db.prepare('DELETE FROM donations WHERE id = ?').run(id);
  });
  delTx();
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_DONATION', 'donations', id, `Deleted donation ${row.reference_code}`);
  res.json({ donations: listDonations() });
});

// --- Legal Profile, Governance & Policies ---
app.put('/api/admin/legal-profile', requireAuth, requireModulePermission('governance'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const current = getLegalProfile();
  const rawSocialLinks = b.socialLinks || current.socialLinks;
  const socialLinks = {
    facebook: String(rawSocialLinks.facebook || '').trim(),
    linkedin: String(rawSocialLinks.linkedin || '').trim(),
    instagram: String(rawSocialLinks.instagram || '').trim(),
    youtube: String(rawSocialLinks.youtube || '').trim(),
    whatsapp: normalizeWhatsappUrl(String(rawSocialLinks.whatsapp || '')) || String(rawSocialLinks.whatsapp || '').trim(),
    tiktok: String(rawSocialLinks.tiktok || '').trim(),
    x: String(rawSocialLinks.x || '').trim(),
  };
  for (const url of Object.values(socialLinks)) {
    if (typeof url === 'string' && url.length > 0 && !isSafeUrl(url)) {
      res.status(400).json({ error: 'Social media URL must use https:// or http:// (or enter a WhatsApp phone number).' });
      return;
    }
  }
  const saved = saveLegalProfile({
    ...current,
    ...b,
    socialLinks,
  });
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'UPDATE_LEGAL_PROFILE', 'settings', 'legal_profile', 'Updated institutional legal identity, social links, or payment configuration.');
  res.json({ legal: saved });
});

app.post('/api/admin/policies', requireAuth, requireModulePermission('governance'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = sanitizeText(b.title, 180);
  if (!title) {
    res.status(400).json({ error: 'Policy title is required.' });
    return;
  }
  const status = sanitizeText(b.approvalStatus, 60) || 'Pending Internal Board Approval';
  if (!['Approved', 'Pending Internal Board Approval', 'Under Review'].includes(status)) {
    res.status(400).json({ error: 'Invalid policy approval status.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('POL');
  const today = new Date().toISOString().slice(0, 10);
  const approvalDate = sanitizeText(b.approvalDate, 40) || (status === 'Approved' ? today : '');
  db.prepare(`
    INSERT INTO policies (id, title, category, approval_status, version, approval_date, last_updated, summary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      category = excluded.category,
      approval_status = excluded.approval_status,
      version = excluded.version,
      approval_date = excluded.approval_date,
      last_updated = excluded.last_updated,
      summary = excluded.summary
  `).run(
    id,
    title,
    sanitizeText(b.category, 80) || 'Governance',
    status,
    sanitizeText(b.version, 30) || 'v1.0',
    approvalDate,
    today,
    sanitizeText(b.summary, 800),
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_POLICY', 'policies', id, `Saved policy ${title}`);
  res.json({ policies: listPolicies() });
});

app.put('/api/admin/policies/:id', requireAuth, requireModulePermission('governance'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const b = req.body || {};
  const status = sanitizeText(b.approvalStatus, 60);
  if (!['Approved', 'Pending Internal Board Approval', 'Under Review'].includes(status)) {
    res.status(400).json({ error: 'Invalid policy approval status.' });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  const approvalDate = b.approvalDate ? sanitizeText(b.approvalDate, 40) : status === 'Approved' ? today : '';
  db.prepare(
    'UPDATE policies SET approval_status = ?, version = ?, approval_date = COALESCE(NULLIF(?, ""), approval_date), last_updated = ?, summary = COALESCE(?, summary), title = COALESCE(?, title), category = COALESCE(?, category) WHERE id = ?',
  ).run(
    status,
    sanitizeText(b.version, 30) || 'v1.0',
    approvalDate,
    today,
    b.summary ? sanitizeText(b.summary, 600) : null,
    b.title ? sanitizeText(b.title, 180) : null,
    b.category ? sanitizeText(b.category, 80) : null,
    id,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'UPDATE_POLICY', 'policies', id, `Set policy ${id} status to ${status}`);
  res.json({ policies: listPolicies() });
});

app.delete('/api/admin/policies/:id', requireAuth, requireModulePermission('governance'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM policies WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_POLICY', 'policies', id, `Deleted policy ${id}`);
  res.json({ policies: listPolicies() });
});

// --- Partners ---
app.post('/api/admin/partners', requireAuth, requireModulePermission('governance'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const partner = {
    name: sanitizeText(b.name, 140),
    websiteUrl: sanitizeText(b.websiteUrl, 240),
    logoUrl: sanitizeText(b.logoUrl, 300),
    startDate: sanitizeText(b.startDate, 20),
    endDate: sanitizeText(b.endDate, 20),
    verifiedDate: sanitizeText(b.verifiedDate, 20),
    permissionRef: sanitizeText(b.permissionRef, 240),
    recognitionAuthorized: b.recognitionAuthorized === true,
  };
  const projectId = sanitizeText(b.projectId, 60) || null;
  const error =
    getPartnerInputError(partner) || (projectId && !getProjectById(projectId) ? 'Selected project was not found.' : null);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('PRT');
  db.prepare(`
    INSERT INTO partners (
      id, name, category, recognition_authorized, description, website_url, verified_date,
      logo_url, project_id, start_date, end_date, permission_ref
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      recognition_authorized = excluded.recognition_authorized,
      description = excluded.description,
      website_url = excluded.website_url,
      verified_date = excluded.verified_date,
      logo_url = excluded.logo_url,
      project_id = excluded.project_id,
      start_date = excluded.start_date,
      end_date = excluded.end_date,
      permission_ref = excluded.permission_ref
  `).run(
    id,
    partner.name,
    sanitizeText(b.category, 80) || 'Institutional Partner',
    partner.recognitionAuthorized ? 1 : 0,
    sanitizeText(b.description, 400),
    partner.websiteUrl,
    partner.verifiedDate,
    partner.logoUrl,
    projectId,
    partner.startDate,
    partner.endDate,
    partner.permissionRef,
  );
  writeAuditLog(
    req.adminUser!.email,
    req.adminUser!.role,
    'SAVE_PARTNER',
    'partners',
    id,
    `Saved partner (${partner.recognitionAuthorized ? 'public' : 'hidden'}): ${partner.name}`,
  );
  res.status(201).json({ partners: listPartners(false) });
});

app.delete('/api/admin/partners/:id', requireAuth, requireModulePermission('governance'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM partners WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_PARTNER', 'partners', id, `Deleted partner ${id}`);
  res.json({ partners: listPartners(false) });
});

// --- Photo Gallery ---
// Adding a photo publishes it at once, so contributors, whose work needs review, may not.
const requireGalleryAccess: express.RequestHandler = (req: AuthedRequest, res, next) => {
  if (req.adminUser!.role === 'Volunteer/Contributor') {
    res.status(403).json({ error: 'Contributors cannot change the public gallery.' });
    return;
  }
  next();
};

app.post('/api/admin/gallery', requireAuth, requireModulePermission('media'), requireGalleryAccess, (req: AuthedRequest, res) => {
  const b = req.body || {};
  const imageUrl = sanitizeText(b.imageUrl, 300);
  const captionEn = sanitizeText(b.captionEn, 200);
  const photoDate = sanitizeText(b.photoDate, 10);
  const error = !imageUrl || !isSafeUrl(imageUrl)
    ? 'Choose or upload a photo.'
    : !captionEn
      ? 'An English caption is required.'
      : photoDate && !/^\d{4}-\d{2}-\d{2}$/.test(photoDate)
        ? 'The photo date is not valid.'
        : b.consentRecorded !== true
          ? 'Recorded consent is required before a photo can be published.'
          : null;
  if (error) {
    res.status(400).json({ error });
    return;
  }
  const id = generateSafeId('GAL');
  db.prepare('INSERT INTO gallery_photos VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id,
    imageUrl,
    captionEn,
    sanitizeText(b.captionBn, 200),
    sanitizeText(b.photoPlace, 120),
    photoDate,
    new Date().toISOString(),
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'ADD_GALLERY_PHOTO', 'gallery_photos', id, `Published with consent confirmed: ${captionEn} (${imageUrl})`);
  res.status(201).json({ gallery: listGalleryPhotos() });
});

app.delete('/api/admin/gallery/:id', requireAuth, requireModulePermission('media'), requireGalleryAccess, (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  if (db.prepare('DELETE FROM gallery_photos WHERE id = ?').run(id).changes === 0) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_GALLERY_PHOTO', 'gallery_photos', id, `Removed gallery photo ${id}`);
  res.json({ gallery: listGalleryPhotos() });
});

app.post('/api/admin/videos', requireAuth, requireModulePermission('media'), requireGalleryAccess, (req: AuthedRequest, res) => {
  const b = req.body || {};
  const titleEn = sanitizeText(b.titleEn, 200);
  const videoUrl = String(b.videoUrl || '').trim();
  const recordedDate = sanitizeText(b.recordedDate, 10);
  const status = b.status === 'Draft' ? 'Draft' : 'Published';
  const error = !titleEn
    ? 'An English title is required.'
    : videoUrl.length > 500 || !parseVideoUrl(videoUrl)
      ? 'Use a YouTube or Vimeo video link, or an https:// link that ends in .mp4.'
      : recordedDate && !/^\d{4}-\d{2}-\d{2}$/.test(recordedDate)
        ? 'The recording date is not valid.'
        : status === 'Published' && b.consentRecorded !== true
          ? 'Recorded consent is required before a video can be published.'
          : null;
  if (error) {
    res.status(400).json({ error });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('VID');
  db.prepare(`
    INSERT INTO gallery_videos VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET title_en = excluded.title_en, title_bn = excluded.title_bn, category = excluded.category,
      video_url = excluded.video_url, location = excluded.location, recorded_date = excluded.recorded_date,
      description_en = excluded.description_en, description_bn = excluded.description_bn, status = excluded.status
  `).run(
    id,
    titleEn,
    sanitizeText(b.titleBn, 200),
    sanitizeText(b.category, 80),
    videoUrl,
    sanitizeText(b.location, 120),
    recordedDate,
    sanitizeText(b.descriptionEn, 600),
    sanitizeText(b.descriptionBn, 600),
    status,
    new Date().toISOString(),
  );
  const note = status === 'Published' ? 'Published with consent confirmed' : 'Saved as draft';
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_GALLERY_VIDEO', 'gallery_videos', id, `${note}: ${titleEn} (${videoUrl})`);
  res.status(201).json({ videos: listGalleryVideos() });
});

app.delete('/api/admin/videos/:id', requireAuth, requireModulePermission('media'), requireGalleryAccess, (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  if (db.prepare('DELETE FROM gallery_videos WHERE id = ?').run(id).changes === 0) {
    res.status(404).json({ error: 'Video not found.' });
    return;
  }
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_GALLERY_VIDEO', 'gallery_videos', id, `Removed gallery video ${id}`);
  res.json({ videos: listGalleryVideos() });
});

// --- News & Editorial CMS (with Workflow Validation) ---
app.post('/api/admin/news', requireAuth, requireModulePermission('news'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const titleEn = sanitizeText(b.titleEn, 180);
  if (!titleEn) {
    res.status(400).json({ error: 'Article English title is required.' });
    return;
  }
  const imageUrl = sanitizeText(b.imageUrl, 300) || '/src/assets/images/hero_community_education_1795800126023.jpg';
  if (!isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid news image URL.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('NWS');
  const requestedStatus = (sanitizeText(b.status, 30) || 'Draft') as WorkflowStatus;
  const consentRecorded = b.consentRecorded === undefined ? true : Boolean(b.consentRecorded);
  const isIllustration = Boolean(b.isIllustration);
  if (requestedStatus === 'Published' && !canPublishPhotoRecord({ imageUrl, consentRecorded, isIllustration })) {
    res.status(400).json({ error: 'Photo Policy: confirm "Consent recorded" or mark image as "Illustration" before publishing.' });
    return;
  }
  const existing = db.prepare('SELECT status, slug FROM news_items WHERE id = ?').get(id) as
    | { status: WorkflowStatus; slug: string }
    | undefined;
  const currentStatus: WorkflowStatus = existing ? existing.status : 'Draft';

  if (existing && !canTransitionWorkflow(currentStatus, requestedStatus, req.adminUser!.role)) {
    res.status(403).json({
      error: `Cannot transition editorial item from ${currentStatus} to ${requestedStatus} as ${req.adminUser!.role}.`,
    });
    return;
  }
  if (!existing && requestedStatus === 'Published' && req.adminUser!.role === 'Volunteer/Contributor') {
    res.status(403).json({ error: 'Contributors must submit drafts for review before publishing.' });
    return;
  }

  const slug =
    existing?.slug ||
    sanitizeText(b.slug, 140) ||
    `${titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${id.toLowerCase()}`;
  const today = new Date().toISOString().slice(0, 10);

  db.prepare(`
    INSERT INTO news_items (
      id, slug, content_type, title_en, title_bn, summary_en, summary_bn,
      body_en, body_bn, location, publication_date, author, related_project_id,
      image_url, photo_place, photo_date, consent_recorded, is_illustration,
      seo_title, seo_description, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      content_type = excluded.content_type,
      title_en = excluded.title_en,
      title_bn = excluded.title_bn,
      summary_en = excluded.summary_en,
      summary_bn = excluded.summary_bn,
      body_en = excluded.body_en,
      body_bn = excluded.body_bn,
      location = excluded.location,
      publication_date = excluded.publication_date,
      related_project_id = excluded.related_project_id,
      image_url = excluded.image_url,
      photo_place = excluded.photo_place,
      photo_date = excluded.photo_date,
      consent_recorded = excluded.consent_recorded,
      is_illustration = excluded.is_illustration,
      seo_title = excluded.seo_title,
      seo_description = excluded.seo_description,
      status = excluded.status
  `).run(
    id,
    slug,
    sanitizeText(b.contentType, 40) || 'News',
    titleEn,
    sanitizeText(b.titleBn, 180) || titleEn,
    sanitizeText(b.summaryEn, 400),
    sanitizeText(b.summaryBn, 400),
    sanitizeText(b.bodyEn, 6000),
    sanitizeText(b.bodyBn, 6000),
    sanitizeText(b.location, 100) || 'Dhaka, Bangladesh',
    sanitizeText(b.publicationDate, 20) || today,
    req.adminUser!.fullName,
    b.relatedProjectId ? sanitizeText(b.relatedProjectId, 40) : null,
    imageUrl,
    sanitizeText(b.photoPlace, 120),
    sanitizeText(b.photoDate, 40),
    consentRecorded ? 1 : 0,
    isIllustration ? 1 : 0,
    sanitizeText(b.seoTitle, 160) || titleEn,
    sanitizeText(b.seoDescription, 240) || sanitizeText(b.summaryEn, 240),
    requestedStatus,
  );

  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_NEWS', 'news_items', id, `Saved editorial item (${requestedStatus}): ${titleEn}`);
  res.json({ news: listNews(false) });
});

app.delete('/api/admin/news/:id', requireAuth, requireModulePermission('news'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM news_items WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_NEWS', 'news_items', id, `Deleted editorial item ${id}`);
  res.json({ news: listNews(false) });
});

// --- Funding Opportunities Tracker ---
app.post('/api/admin/funding', requireAuth, requireModulePermission('funding'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = sanitizeText(b.title, 180);
  if (!title) {
    res.status(400).json({ error: 'Funding opportunity title is required.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('FND');
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO funding_opportunities (id, title, donor_type, organization, deadline, stage, focal_officer, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      donor_type = excluded.donor_type,
      organization = excluded.organization,
      deadline = excluded.deadline,
      stage = excluded.stage,
      focal_officer = excluded.focal_officer,
      notes = excluded.notes,
      updated_at = excluded.updated_at
  `).run(
    id,
    title,
    sanitizeText(b.donorType, 60) || 'Institutional Grant',
    sanitizeText(b.organization, 140),
    sanitizeText(b.deadline, 20) || '2027-06-30',
    sanitizeText(b.stage, 40) || 'Identified',
    sanitizeText(b.focalOfficer, 100) || req.adminUser!.fullName,
    sanitizeText(b.notes, 1000),
    today,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_FUNDING_OPPORTUNITY', 'funding_opportunities', id, `Updated funding tracker: ${title}`);
  res.json({ funding: listFundingOpportunities() });
});

app.delete('/api/admin/funding/:id', requireAuth, requireModulePermission('funding'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM funding_opportunities WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_FUNDING_OPPORTUNITY', 'funding_opportunities', id, `Deleted funding opportunity ${id}`);
  res.json({ funding: listFundingOpportunities() });
});

// --- Submissions & Safeguarding Status Updates & Delete ---
app.patch('/api/admin/submissions/:id', requireAuth, requireModulePermission('submissions'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const status = sanitizeText(req.body?.status, 30);
  if (!['New', 'In Review', 'Responded', 'Archived'].includes(status)) {
    res.status(400).json({ error: 'Invalid submission status.' });
    return;
  }
  db.prepare('UPDATE submissions SET status = ? WHERE id = ?').run(status, id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'UPDATE_SUBMISSION', 'submissions', id, `Changed submission ${id} to ${status}`);
  res.json({ submissions: listSubmissions() });
});

app.delete('/api/admin/submissions/:id', requireAuth, requireModulePermission('submissions'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_SUBMISSION', 'submissions', id, `Deleted submission ${id}`);
  res.json({ submissions: listSubmissions() });
});

app.patch('/api/admin/safeguarding/:id', requireAuth, requireModulePermission('safeguarding'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const b = req.body || {};
  const status = b.status ? sanitizeText(b.status, 40) : undefined;
  const redactPii = Boolean(b.redactPii);

  if (status && !['Received', 'Under Confidential Review', 'Escalated', 'Closed', 'Archived'].includes(status)) {
    res.status(400).json({ error: 'Invalid safeguarding report status.' });
    return;
  }
  if (redactPii) {
    db.prepare(
      'UPDATE safeguarding_reports SET is_anonymous = 1, redacted = 1, reporter_name = ?, reporter_contact = ?, status = COALESCE(?, status) WHERE id = ?',
    ).run(
      encryptSensitiveText('[Redacted by Safeguarding Officer]'),
      encryptSensitiveText('[Redacted]'),
      status || 'Archived',
      id,
    );
    writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'REDACT_SAFEGUARDING', 'safeguarding_reports', id, `Redacted reporter PII and archived safeguarding case ${id}`);
  } else if (status) {
    db.prepare('UPDATE safeguarding_reports SET status = ? WHERE id = ?').run(status, id);
    writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'UPDATE_SAFEGUARDING', 'safeguarding_reports', id, `Updated confidential case status to ${status}`);
  }
  res.json({ safeguarding: listSafeguardingReports() });
});

app.delete('/api/admin/safeguarding/:id', requireAuth, requireModulePermission('safeguarding'), (_req: AuthedRequest, res) => {
  res.status(403).json({
    error: 'Safeguarding records cannot be permanently deleted. Use Archived or Redact Reporter PII to preserve whistleblower governance accountability.',
  });
});

// --- Community Voice Moderation ---
app.patch('/api/admin/community-verifications/:id', requireAuth, requireModulePermission('community-voice'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const status = sanitizeText(req.body?.status, 30);
  const moderatorNotes = sanitizeText(req.body?.moderatorNotes, 400);
  if (!['Pending Review', 'Verified', 'Flagged'].includes(status)) {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }
  db.prepare('UPDATE community_verifications SET status = ?, moderator_notes = ? WHERE id = ?').run(status, moderatorNotes, id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'MODERATE_COMMUNITY_VOICE', 'community_verifications', id, `Set community verification ${id} to ${status}`);
  res.json({ communityVerifications: listCommunityVerifications(false) });
});

app.delete('/api/admin/community-verifications/:id', requireAuth, requireModulePermission('community-voice'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM community_verifications WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_COMMUNITY_VOICE', 'community_verifications', id, `Deleted community verification ${id}`);
  res.json({ communityVerifications: listCommunityVerifications(false) });
});

// --- RBAC User Management (Super Administrator Only) ---
app.post('/api/admin/users', requireAuth, requireModulePermission('users'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const email = sanitizeText(b.email, 160).toLowerCase();
  const fullName = sanitizeText(b.fullName, 120);
  const role = sanitizeText(b.role, 50) as AdminRole;
  const password = typeof b.password === 'string' ? b.password : '';

  const validRoles: AdminRole[] = [
    'Super Administrator',
    'Executive/Approver',
    'Program Manager',
    'Finance Officer',
    'Communications Officer',
    'Project Officer',
    'Volunteer/Contributor',
  ];
  if (!validRoles.includes(role)) {
    res.status(400).json({ error: 'Invalid RBAC role.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 2) {
    res.status(400).json({ error: 'Valid email and full name are required.' });
    return;
  }
  const pwCheck = validateStrongPassword(password);
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.reason });
    return;
  }

  const id = generateSafeId('USR');
  try {
    db.prepare(`
      INSERT INTO admin_users (id, email, full_name, role, password_hash, mfa_enabled, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, email, fullName, role, hashPassword(password), 1, new Date().toISOString());
  } catch {
    res.status(409).json({ error: 'An administrator account with this email already exists.' });
    return;
  }
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'CREATE_ADMIN_USER', 'admin_users', id, `Created ${role} account for ${email}`);
  res.status(201).json({ users: listAdminUsers() });
});

app.patch('/api/admin/users/:id/role', requireAuth, requireModulePermission('users'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  if (id === req.adminUser!.id) {
    res.status(400).json({ error: 'Cannot downgrade or change the active Super Administrator session role directly.' });
    return;
  }
  const role = sanitizeText(req.body?.role, 50) as AdminRole;
  const validRoles: AdminRole[] = [
    'Super Administrator',
    'Executive/Approver',
    'Program Manager',
    'Finance Officer',
    'Communications Officer',
    'Project Officer',
    'Volunteer/Contributor',
  ];
  if (!validRoles.includes(role)) {
    res.status(400).json({ error: 'Invalid role selected.' });
    return;
  }
  const existing = db.prepare('SELECT id, email FROM admin_users WHERE id = ?').get(id) as
    | { id: string; email: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  db.prepare('UPDATE admin_users SET role = ? WHERE id = ?').run(role, id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'UPDATE_USER_ROLE', 'admin_users', id, `Changed role for ${existing.email} -> ${role}`);
  res.json({ users: listAdminUsers() });
});

app.patch('/api/admin/users/:id/password', requireAuth, requireModulePermission('users'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';
  const pwCheck = validateStrongPassword(newPassword);
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.reason });
    return;
  }
  const existing = db.prepare('SELECT id, email FROM admin_users WHERE id = ?').get(id) as
    | { id: string; email: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), id);
  deleteUserSessions(id, req.authToken);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'RESET_USER_PASSWORD', 'admin_users', id, `Reset password for ${existing.email}`);
  res.json({ users: listAdminUsers() });
});

app.post('/api/admin/users/:id/reset-2fa', requireAuth, requireModulePermission('users'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const existing = db.prepare('SELECT email FROM admin_users WHERE id = ?').get(id) as { email: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  resetTwoFactor(id);
  deleteUserSessions(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'RESET_2FA', 'admin_users', id, `Reset two-factor authentication for ${existing.email}`);
  res.json({ users: listAdminUsers() });
});

app.post('/api/admin/backups', requireAuth, requireModulePermission('users'), async (req: AuthedRequest, res) => {
  try {
    const backup = await runBackup();
    writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'CREATE_BACKUP', 'backups', backup.file, 'Created an encrypted backup');
    res.status(201).json({ backups: getBackupStatus() });
  } catch (err) {
    console.error('Backup failed:', err);
    res.status(500).json({ error: getBackupStatus().lastError || 'Backup failed.' });
  }
});

app.get('/api/admin/backups/:file', requireAuth, requireModulePermission('users'), (req: AuthedRequest, res) => {
  const backup = getBackupStatus().backups.find((b) => b.file === req.params.file);
  if (!backup) {
    res.status(404).json({ error: 'Backup not found.' });
    return;
  }
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DOWNLOAD_BACKUP', 'backups', backup.file, 'Downloaded an encrypted backup');
  res.attachment(backup.file).sendFile(path.join(BACKUP_DIR, backup.file), { dotfiles: 'allow' });
});

app.delete('/api/admin/users/:id', requireAuth, requireModulePermission('users'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  if (id === req.adminUser!.id) {
    res.status(400).json({ error: 'You cannot delete the currently signed-in administrator account.' });
    return;
  }
  const existing = db.prepare('SELECT id, email FROM admin_users WHERE id = ?').get(id) as
    | { id: string; email: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(id);
  deleteUserSessions(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_ADMIN_USER', 'admin_users', id, `Removed staff account ${existing.email}`);
  res.json({ users: listAdminUsers() });
});

// ============================================================
// PHASE 6-10 ADMIN: EXCHANGE RATES, UNIT COSTS, MATCHING PLEDGES,
// P2P FUNDRAISERS, VOLUNTEER HOURS, FIELD DIARIES, NEWSLETTER & AI HELPER
// ============================================================

app.put('/api/admin/exchange-rates', requireAuth, requireModulePermission('growth'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const usdToBdt = Number(b.usdToBdt);
  const gbpToBdt = Number(b.gbpToBdt);
  if (!Number.isFinite(usdToBdt) || usdToBdt <= 10 || !Number.isFinite(gbpToBdt) || gbpToBdt <= 10) {
    res.status(400).json({ error: 'Valid positive BDT exchange rates for USD and GBP are required.' });
    return;
  }
  const saved = saveExchangeRates({
    usdToBdt,
    gbpToBdt,
    rateDate: sanitizeText(b.rateDate, 20) || new Date().toISOString().slice(0, 10),
    sourceNote: sanitizeText(b.sourceNote, 200) || 'Admin-verified reference rate',
    internationalGatewayEnabled: Boolean(b.internationalGatewayEnabled),
    recurringGatewayEnabled: Boolean(b.recurringGatewayEnabled),
    updatedAt: new Date().toISOString().slice(0, 10),
  });
  writeAuditLog(
    req.adminUser!.email,
    req.adminUser!.role,
    'UPDATE_EXCHANGE_RATES',
    'settings',
    'exchange_rates',
    `Updated reference rates: 1 USD = ${usdToBdt} BDT, 1 GBP = ${gbpToBdt} BDT (${saved.rateDate})`,
  );
  res.json({ exchangeRates: saved });
});

app.post('/api/admin/unit-costs', requireAuth, requireModulePermission('growth'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const projectId = sanitizeText(b.projectId, 40);
  const budgetLineLabel = sanitizeText(b.budgetLineLabel, 140);
  const unitAmountBdt = Math.round(Number(b.unitAmountBdt) || 0);
  const outcomeEn = sanitizeText(b.outcomeEn, 240);
  const outcomeBn = sanitizeText(b.outcomeBn, 240) || outcomeEn;

  if (!projectId || !getProjectById(projectId)) {
    res.status(400).json({ error: 'Unit cost must link to an existing Project ID.' });
    return;
  }
  if (!budgetLineLabel || unitAmountBdt < 50 || !outcomeEn) {
    res.status(400).json({ error: 'Budget line label, unit cost (>= 50 BDT), and outcome description are required.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('UC');
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO project_unit_costs (
      id, project_id, budget_line_label, unit_amount_bdt, outcome_en, outcome_bn, active, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      project_id = excluded.project_id,
      budget_line_label = excluded.budget_line_label,
      unit_amount_bdt = excluded.unit_amount_bdt,
      outcome_en = excluded.outcome_en,
      outcome_bn = excluded.outcome_bn,
      active = excluded.active,
      updated_at = excluded.updated_at
  `).run(id, projectId, budgetLineLabel, unitAmountBdt, outcomeEn, outcomeBn, b.active === false ? 0 : 1, today);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_UNIT_COST', 'project_unit_costs', id, `Saved unit cost for ${projectId}: BDT ${unitAmountBdt}`);
  res.json({ unitCosts: listProjectUnitCosts(false) });
});

app.delete('/api/admin/unit-costs/:id', requireAuth, requireModulePermission('growth'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM project_unit_costs WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_UNIT_COST', 'project_unit_costs', id, `Deleted unit cost ${id}`);
  res.json({ unitCosts: listProjectUnitCosts(false) });
});

app.post('/api/admin/matching-pledges', requireAuth, requireModulePermission('growth'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const sponsorName = sanitizeText(b.sponsorName, 140);
  const signedAgreementRef = sanitizeText(b.signedAgreementRef, 100);
  const capBdt = Math.round(Number(b.capBdt) || 0);
  const pledgeTitleEn = sanitizeText(b.pledgeTitleEn, 180);
  if (!sponsorName || !signedAgreementRef || capBdt < 1000 || !pledgeTitleEn) {
    res.status(400).json({ error: 'Sponsor name, signed agreement reference, pledge title, and cap (>= BDT 1,000) are required.' });
    return;
  }
  const projectId = b.projectId ? sanitizeText(b.projectId, 40) : null;
  if (projectId && !getProjectById(projectId)) {
    res.status(400).json({ error: 'Linked project ID not found.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('MPL');
  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO matching_pledges (
      id, project_id, sponsor_name, pledge_title_en, pledge_title_bn, signed_agreement_ref,
      signed_date, cap_bdt, matched_so_far_bdt, start_date, end_date, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      project_id = excluded.project_id,
      sponsor_name = excluded.sponsor_name,
      pledge_title_en = excluded.pledge_title_en,
      pledge_title_bn = excluded.pledge_title_bn,
      signed_agreement_ref = excluded.signed_agreement_ref,
      signed_date = excluded.signed_date,
      cap_bdt = excluded.cap_bdt,
      start_date = excluded.start_date,
      end_date = excluded.end_date,
      active = excluded.active
  `).run(
    id,
    projectId,
    sponsorName,
    pledgeTitleEn,
    sanitizeText(b.pledgeTitleBn, 180) || pledgeTitleEn,
    signedAgreementRef,
    sanitizeText(b.signedDate, 20) || today,
    capBdt,
    Math.max(0, Math.round(Number(b.matchedSoFarBdt) || 0)),
    sanitizeText(b.startDate, 20) || today,
    sanitizeText(b.endDate, 20) || '2027-06-30',
    b.active === false ? 0 : 1,
    new Date().toISOString(),
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_MATCHING_PLEDGE', 'matching_pledges', id, `Recorded signed matching pledge (${signedAgreementRef}) capped at BDT ${capBdt}`);
  res.json({ matchingPledges: listMatchingPledges() });
});

app.delete('/api/admin/matching-pledges/:id', requireAuth, requireModulePermission('growth'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM matching_pledges WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_MATCHING_PLEDGE', 'matching_pledges', id, `Deleted matching pledge ${id}`);
  res.json({ matchingPledges: listMatchingPledges() });
});

app.patch('/api/admin/fundraisers/:id', requireAuth, requireModulePermission('fundraisers'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const row = db.prepare('SELECT * FROM personal_fundraisers WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Fundraiser not found.' });
    return;
  }
  const b = req.body || {};
  const status = b.status !== undefined ? sanitizeText(b.status, 30) : String(row.status);
  if (!['Pending Approval', 'Approved', 'Rejected', 'Archived'].includes(status)) {
    res.status(400).json({ error: 'Invalid fundraiser moderation status.' });
    return;
  }
  const titleEn = b.titleEn !== undefined ? sanitizeText(b.titleEn, 180) : String(row.title_en);
  const storyEn = b.storyEn !== undefined ? sanitizeText(b.storyEn, 2500) : String(row.story_en);
  const goalBdt = b.goalBdt !== undefined ? Math.max(1000, Math.round(Number(b.goalBdt) || 1000)) : Number(row.goal_bdt);
  const moderationNotes =
    b.moderationNotes !== undefined ? sanitizeText(b.moderationNotes, 400) : String(row.moderation_notes || '');
  const approvedAt = status === 'Approved' ? String(row.approved_at || new Date().toISOString()) : row.approved_at;

  db.prepare(`
    UPDATE personal_fundraisers
    SET status = ?, title_en = ?, story_en = ?, goal_bdt = ?, moderation_notes = ?, approved_at = ?
    WHERE id = ?
  `).run(status, titleEn || String(row.title_en), storyEn || String(row.story_en), goalBdt, moderationNotes, approvedAt, id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'MODERATE_FUNDRAISER', 'personal_fundraisers', id, `Updated fundraiser ${id} -> ${status}`);
  res.json({ fundraisers: listPersonalFundraisers(false) });
});

app.delete('/api/admin/fundraisers/:id', requireAuth, requireModulePermission('fundraisers'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM personal_fundraisers WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_FUNDRAISER', 'personal_fundraisers', id, `Deleted fundraiser ${id}`);
  res.json({ fundraisers: listPersonalFundraisers(false) });
});

app.patch('/api/admin/volunteer-hours/:id', requireAuth, requireModulePermission('volunteers'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const row = db.prepare('SELECT * FROM volunteer_hours WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Volunteer log not found.' });
    return;
  }
  const b = req.body || {};
  const status = b.status !== undefined ? sanitizeText(b.status, 30) : String(row.status);
  if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
    res.status(400).json({ error: 'Invalid volunteer hour status.' });
    return;
  }
  const activityTitle =
    b.activityTitle !== undefined ? sanitizeText(b.activityTitle, 180) : String(row.activity_title);
  const district = b.district !== undefined ? sanitizeText(b.district, 80) : String(row.district);
  const activityDate =
    b.activityDate !== undefined ? sanitizeText(b.activityDate, 20) : String(row.activity_date);
  const hours = b.hours !== undefined ? Math.min(24, Math.max(0.5, Number(b.hours) || 1)) : Number(row.hours);
  const notes = b.notes !== undefined ? sanitizeText(b.notes, 600) : String(row.notes || '');

  db.prepare(
    'UPDATE volunteer_hours SET status = ?, activity_title = ?, district = ?, activity_date = ?, hours = ?, notes = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?',
  ).run(
    status,
    activityTitle || String(row.activity_title),
    district || String(row.district),
    activityDate || String(row.activity_date),
    hours,
    notes,
    req.adminUser!.fullName,
    new Date().toISOString(),
    id,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'REVIEW_VOLUNTEER_HOURS', 'volunteer_hours', id, `Updated volunteer hours ${id} -> ${status} (${hours} hrs)`);
  res.json({ volunteerHours: listVolunteerHours(false, true) });
});

app.delete('/api/admin/volunteer-hours/:id', requireAuth, requireModulePermission('volunteers'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM volunteer_hours WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_VOLUNTEER_HOURS', 'volunteer_hours', id, `Deleted volunteer log ${id}`);
  res.json({ volunteerHours: listVolunteerHours(false, true) });
});

app.post('/api/admin/field-diaries', requireAuth, requireModulePermission('diaries'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const projectId = sanitizeText(b.projectId, 40);
  if (!projectId || !getProjectById(projectId)) {
    res.status(400).json({ error: 'Field diary must link to a valid project ID.' });
    return;
  }
  const titleEn = sanitizeText(b.titleEn, 180);
  const bodyEn = sanitizeText(b.bodyEn, 4000);
  if (!titleEn || !bodyEn) {
    res.status(400).json({ error: 'English title and body are required.' });
    return;
  }
  const imageUrl = sanitizeText(b.imageUrl, 300);
  if (imageUrl && !isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }
  const requestedStatus = (sanitizeText(b.status, 30) || 'Draft') as WorkflowStatus;
  const consentRecorded = Boolean(b.consentRecorded);
  const isIllustration = Boolean(b.isIllustration);
  if (requestedStatus === 'Published' && !canPublishPhotoRecord({ imageUrl, consentRecorded, isIllustration })) {
    res.status(400).json({ error: 'Photo Policy: confirm "Consent recorded" or mark image as "Illustration" before publishing a photo.' });
    return;
  }

  const id = sanitizeText(b.id, 60) || generateSafeId('DRY');
  const existing = db.prepare('SELECT status FROM field_diaries WHERE id = ?').get(id) as
    | { status: WorkflowStatus }
    | undefined;
  const currentStatus: WorkflowStatus = existing ? existing.status : 'Draft';

  if (existing && !canTransitionWorkflow(currentStatus, requestedStatus, req.adminUser!.role)) {
    res.status(403).json({
      error: `Cannot transition field diary from ${currentStatus} to ${requestedStatus} as ${req.adminUser!.role}.`,
    });
    return;
  }
  if (!existing && requestedStatus === 'Published' && req.adminUser!.role === 'Volunteer/Contributor') {
    res.status(403).json({ error: 'Contributors must save drafts for review before publishing.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);
  db.prepare(`
    INSERT INTO field_diaries (
      id, project_id, entry_date, location, officer_name, title_en, title_bn,
      body_en, body_bn, image_url, photo_place, photo_date, consent_recorded, is_illustration,
      status, ai_assisted_draft, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      project_id = excluded.project_id,
      entry_date = excluded.entry_date,
      location = excluded.location,
      officer_name = excluded.officer_name,
      title_en = excluded.title_en,
      title_bn = excluded.title_bn,
      body_en = excluded.body_en,
      body_bn = excluded.body_bn,
      image_url = excluded.image_url,
      photo_place = excluded.photo_place,
      photo_date = excluded.photo_date,
      consent_recorded = excluded.consent_recorded,
      is_illustration = excluded.is_illustration,
      status = excluded.status,
      ai_assisted_draft = excluded.ai_assisted_draft,
      updated_at = excluded.updated_at
  `).run(
    id,
    projectId,
    sanitizeText(b.entryDate, 20) || today,
    sanitizeText(b.location, 120) || 'Bangladesh',
    sanitizeText(b.officerName, 120) || req.adminUser!.fullName,
    titleEn,
    sanitizeText(b.titleBn, 180) || titleEn,
    bodyEn,
    sanitizeText(b.bodyBn, 4000) || bodyEn,
    imageUrl,
    sanitizeText(b.photoPlace, 120),
    sanitizeText(b.photoDate, 40),
    consentRecorded ? 1 : 0,
    isIllustration ? 1 : 0,
    requestedStatus,
    b.aiAssistedDraft ? 1 : 0,
    nowIso,
    today,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_FIELD_DIARY', 'field_diaries', id, `Saved field diary (${requestedStatus}): ${titleEn}`);
  res.json({ fieldDiaries: listFieldDiaries(false) });
});

app.delete('/api/admin/field-diaries/:id', requireAuth, requireModulePermission('diaries'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM field_diaries WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_FIELD_DIARY', 'field_diaries', id, `Deleted field diary ${id}`);
  res.json({ fieldDiaries: listFieldDiaries(false) });
});

app.post('/api/admin/newsletter/issues', requireAuth, requireModulePermission('newsletter'), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const monthLabel = sanitizeText(b.monthLabel, 40);
  const subjectEn = sanitizeText(b.subjectEn, 180);
  const projectUpdateSummaryEn = sanitizeText(b.projectUpdateSummaryEn, 2000);
  const financialSummaryEn = sanitizeText(b.financialSummaryEn, 1500);
  if (!monthLabel || !subjectEn || !projectUpdateSummaryEn || !financialSummaryEn) {
    res.status(400).json({ error: 'Month label, subject, 1 project update summary, and 1 financial summary are required.' });
    return;
  }
  const id = sanitizeText(b.id, 60) || generateSafeId('NLI');
  db.prepare(`
    INSERT INTO newsletter_issues (
      id, month_label, subject_en, subject_bn, project_update_id,
      project_update_summary_en, project_update_summary_bn,
      financial_summary_en, financial_summary_bn, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?)
    ON CONFLICT(id) DO UPDATE SET
      month_label = excluded.month_label,
      subject_en = excluded.subject_en,
      subject_bn = excluded.subject_bn,
      project_update_id = excluded.project_update_id,
      project_update_summary_en = excluded.project_update_summary_en,
      project_update_summary_bn = excluded.project_update_summary_bn,
      financial_summary_en = excluded.financial_summary_en,
      financial_summary_bn = excluded.financial_summary_bn
  `).run(
    id,
    monthLabel,
    subjectEn,
    sanitizeText(b.subjectBn, 180) || subjectEn,
    b.projectUpdateId ? sanitizeText(b.projectUpdateId, 40) : null,
    projectUpdateSummaryEn,
    sanitizeText(b.projectUpdateSummaryBn, 2000) || projectUpdateSummaryEn,
    financialSummaryEn,
    sanitizeText(b.financialSummaryBn, 1500) || financialSummaryEn,
    new Date().toISOString(),
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'SAVE_NEWSLETTER_ISSUE', 'newsletter_issues', id, `Saved monthly newsletter issue ${monthLabel}`);
  res.json({ newsletterIssues: listNewsletterIssues() });
});

app.post('/api/admin/newsletter/issues/:id/send', requireAuth, requireModulePermission('newsletter'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  const issue = db.prepare('SELECT id FROM newsletter_issues WHERE id = ?').get(id) as { id: string } | undefined;
  if (!issue) {
    res.status(404).json({ error: 'Newsletter issue not found.' });
    return;
  }
  const confirmedCount = (
    db.prepare("SELECT COUNT(*) as c FROM newsletter_subscribers WHERE status = 'Confirmed'").get() as { c: number }
  ).c;
  db.prepare("UPDATE newsletter_issues SET status = 'Sent', sent_at = ?, recipient_count = ? WHERE id = ?").run(
    new Date().toISOString(),
    confirmedCount,
    id,
  );
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DISPATCH_NEWSLETTER_ISSUE', 'newsletter_issues', id, `Logged monthly newsletter dispatch to ${confirmedCount} confirmed subscribers (each includes one-click unsubscribe link).`);
  res.json({ newsletterIssues: listNewsletterIssues() });
});

app.delete('/api/admin/newsletter/issues/:id', requireAuth, requireModulePermission('newsletter'), (req: AuthedRequest, res) => {
  const id = sanitizeText(req.params.id, 60);
  db.prepare('DELETE FROM newsletter_issues WHERE id = ?').run(id);
  writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'DELETE_NEWSLETTER_ISSUE', 'newsletter_issues', id, `Deleted newsletter issue ${id}`);
  res.json({ newsletterIssues: listNewsletterIssues() });
});

app.post('/api/admin/ai/draft', authLimiter, requireAuth, requireModulePermission('diaries'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const mode = ['draft-update', 'translate-en-to-bn', 'translate-bn-to-en'].includes(String(b.mode))
    ? (String(b.mode) as 'draft-update' | 'translate-en-to-bn' | 'translate-bn-to-en')
    : 'draft-update';
  try {
    const draft = await generateAdminDraft({
      mode,
      sourceText: sanitizeText(b.sourceText, 4000),
      projectId: b.projectId ? sanitizeText(b.projectId, 40) : undefined,
    });
    writeAuditLog(req.adminUser!.email, req.adminUser!.role, 'AI_DRAFT_HELPER', 'field_diaries', b.projectId || 'general', `Generated Draft-only staff text via ${mode} helper.`);
    res.json({ draft });
  } catch (err) {
    if (err instanceof AiServiceError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Unexpected AI helper error.' });
  }
});

// Ensure unknown /api routes NEVER fall through to HTML index.html
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Ensure Express body-parser / runtime errors (such as PayloadTooLargeError) ALWAYS return JSON
app.use(
  (
    err: { type?: string; status?: number; statusCode?: number; message?: string },
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    if (!err) {
      next();
      return;
    }
    if (err.type === 'entity.too.large' || err.status === 413 || err.statusCode === 413) {
      res.status(413).json({ error: 'File or request payload exceeds maximum allowed size (10 MB max per file).' });
      return;
    }
    if (req.path.startsWith('/api')) {
      const code = err.status || err.statusCode || 500;
      if (code >= 500) console.error(err);
      res.status(code >= 400 && code < 600 ? code : 500).json({
        error: (code < 500 && err.message) || 'Server error while processing request.',
      });
      return;
    }
    next(err);
  },
);

// ============================================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC HOSTING (PORT 3000)
// ============================================================

async function startServer() {
  await saveDatabase(); // stops the start if the bucket is missing or not writable
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AURA Foundation platform listening on http://localhost:${port}`);
    startMaintenance();
  });
}

startServer();
