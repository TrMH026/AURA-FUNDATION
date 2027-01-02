import type {
  AdminRole,
  Campaign,
  CurrencyCode,
  DonationRecord,
  FieldDiaryEntry,
  HeroSlide,
  ImpactIndicator,
  LegalProfile,
  MatchingPledge,
  Project,
  ProjectActivity,
  ProjectUnitCost,
  VolunteerHourEntry,
  WorkflowStatus,
} from './types.ts';

/**
 * Filter and order hero slides so only Published slides within their active
 * date window appear on the homepage. Expired campaigns never stay visible.
 */
export function getActiveHeroSlides(slides: HeroSlide[], todayIso: string): HeroSlide[] {
  const today = todayIso.slice(0, 10);
  return slides
    .filter((slide) => {
      if (slide.status !== 'Published') return false;
      if (slide.startDate && slide.startDate > today) return false;
      if (slide.endDate && slide.endDate < today) return false;
      return true;
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

/**
 * Calculate verified project progress strictly from completed vs total planned
 * activities. Returns null when no planned activities exist yet.
 */
export function calculateProjectProgress(activities: ProjectActivity[]): number | null {
  if (!Array.isArray(activities) || activities.length === 0) {
    return null;
  }
  const completedCount = activities.filter((item) => item.completed).length;
  return Math.round((completedCount / activities.length) * 100);
}

/**
 * Calculate remaining budget and funding gap without ever conflating
 * commitments with actual expenditure.
 */
export function computeProjectFinancials(project: Pick<
  Project,
  'approvedBudgetBdt' | 'fundingReceivedBdt' | 'fundingCommittedBdt' | 'fundingTransferredBdt' | 'expenditureBdt'
>) {
  const approved = Math.max(0, Number(project.approvedBudgetBdt) || 0);
  const received = Math.max(0, Number(project.fundingReceivedBdt) || 0);
  const committed = Math.max(0, Number(project.fundingCommittedBdt) || 0);
  const transferred = Math.max(0, Number(project.fundingTransferredBdt) || 0);
  const spent = Math.max(0, Number(project.expenditureBdt) || 0);

  const remainingFundsOnHand = Math.max(0, received - spent);
  const fundingGap = Math.max(0, approved - received);
  const utilizationPercent = received > 0 ? Math.min(100, Math.round((spent / received) * 100)) : 0;

  return {
    approved,
    received,
    committed,
    transferred,
    spent,
    remainingFundsOnHand,
    fundingGap,
    utilizationPercent,
  };
}

/**
 * Compute remaining campaign need strictly from verified received funds.
 */
export function computeCampaignSummary(campaign: Campaign) {
  const target = Math.max(0, Number(campaign.fundingTargetBdt) || 0);
  const received = Math.max(0, Number(campaign.fundsReceivedBdt) || 0);
  const allocated = Math.max(0, Number(campaign.fundsAllocatedBdt) || 0);
  const utilized = Math.max(0, Number(campaign.fundsUtilizedBdt) || 0);
  const remainingNeed = Math.max(0, target - received);
  const progressPercent = target > 0 ? Math.min(100, Math.round((received / target) * 100)) : 0;

  return {
    target,
    received,
    allocated,
    utilized,
    remainingNeed,
    progressPercent,
  };
}

/**
 * Validate a donation payload before initiating sandbox/live processing.
 */
export interface DonationValidationInput {
  amount: number;
  currency: string;
  donationType: string;
  allocationType: string;
  projectId?: string | null;
  donorName: string;
  donorEmail: string;
  isAnonymous: boolean;
  paymentMethod: string;
  honoureeEmail?: string;
}

export function validateDonationInput(input: DonationValidationInput): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.push('Donation amount must be a positive number.');
  }
  if (input.currency === 'BDT' && amount < 100) {
    errors.push('Minimum BDT donation amount is BDT 100.');
  }
  if (input.currency === 'USD' && amount < 2) {
    errors.push('Minimum USD donation amount is USD 2.');
  }
  if (input.currency === 'GBP' && amount < 2) {
    errors.push('Minimum GBP donation amount is GBP 2.');
  }
  if (input.currency !== 'BDT' && input.currency !== 'USD' && input.currency !== 'GBP') {
    errors.push('Unsupported currency selected.');
  }
  if (input.donationType !== 'one-time' && input.donationType !== 'recurring') {
    errors.push('Invalid donation frequency.');
  }
  if (input.allocationType !== 'project' && input.allocationType !== 'general') {
    errors.push('Invalid fund allocation selection.');
  }
  if (input.allocationType === 'project' && (!input.projectId || !input.projectId.trim())) {
    errors.push('Please select a target project for a restricted project donation.');
  }
  if (!input.isAnonymous && (!input.donorName || input.donorName.trim().length < 2)) {
    errors.push('Please enter your full name or choose anonymous donation.');
  }
  const email = (input.donorEmail || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Please enter a valid email address for receipt delivery.');
  }
  const honoureeEmail = (input.honoureeEmail || '').trim();
  if (honoureeEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(honoureeEmail)) {
    errors.push('Please enter a valid honouree email address or leave it blank.');
  }
  if (!input.paymentMethod || !input.paymentMethod.trim()) {
    errors.push('Please choose a payment method.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Convert currency to BDT using a transparent reference rate for ledger aggregation.
 */
export function convertToBdt(
  amount: number,
  currency: CurrencyCode,
  rateOrRates: number | { usdToBdt?: number; gbpToBdt?: number } = 120,
): number {
  const usdRate = typeof rateOrRates === 'number' ? rateOrRates : Number(rateOrRates.usdToBdt || 120);
  const gbpRate = typeof rateOrRates === 'number' ? Math.round(rateOrRates * 1.26) : Number(rateOrRates.gbpToBdt || 152);
  if (currency === 'USD') {
    return Math.round(amount * usdRate);
  }
  if (currency === 'GBP') {
    return Math.round(amount * gbpRate);
  }
  return Math.round(amount);
}

/**
 * Compute real "What your gift does" outcome lines strictly from admin-entered
 * active unit costs linked to the selected project budget line.
 * Returns an empty array if no unit costs exist for that project.
 */
export interface UnitCostImpactRow {
  unitCost: ProjectUnitCost;
  units: number;
  coveragePercent: number;
}

export function computeUnitCostImpacts(
  amountBdt: number,
  unitCosts: ProjectUnitCost[],
  projectId: string | null,
): UnitCostImpactRow[] {
  if (!projectId || !Array.isArray(unitCosts)) return [];
  const matching = unitCosts.filter(
    (item) => item.active && item.projectId === projectId && item.unitAmountBdt > 0,
  );
  if (matching.length === 0) return [];
  const safeAmount = Math.max(0, Number(amountBdt) || 0);
  return matching
    .sort((a, b) => a.unitAmountBdt - b.unitAmountBdt)
    .map((unitCost) => ({
      unitCost,
      units: Math.floor(safeAmount / unitCost.unitAmountBdt),
      coveragePercent: Math.min(100, Math.round((safeAmount / unitCost.unitAmountBdt) * 100)),
    }));
}

/**
 * Compute matched-gift campaign progress strictly against a real, signed pledge cap.
 */
export function computeMatchingPledgeProgress(pledge: MatchingPledge, todayIso: string) {
  const today = todayIso.slice(0, 10);
  const capBdt = Math.max(0, Number(pledge.capBdt) || 0);
  const matchedSoFarBdt = Math.min(capBdt, Math.max(0, Number(pledge.matchedSoFarBdt) || 0));
  const remainingMatchBdt = Math.max(0, capBdt - matchedSoFarBdt);
  const progressPercent = capBdt > 0 ? Math.min(100, Math.round((matchedSoFarBdt / capBdt) * 100)) : 0;
  const hasSignedAgreement = Boolean(pledge.signedAgreementRef && pledge.signedAgreementRef.trim());
  const isWithinDates =
    (!pledge.startDate || pledge.startDate <= today) &&
    (!pledge.endDate || pledge.endDate >= today);
  const isActive = Boolean(pledge.active) && hasSignedAgreement && capBdt > 0 && isWithinDates && remainingMatchBdt > 0;

  return {
    isActive,
    hasSignedAgreement,
    isWithinDates,
    capBdt,
    matchedSoFarBdt,
    remainingMatchBdt,
    progressPercent,
  };
}

export function calculateMatchedContribution(
  donationAmountBdt: number,
  pledge: MatchingPledge | null,
  todayIso: string,
): number {
  if (!pledge) return 0;
  const status = computeMatchingPledgeProgress(pledge, todayIso);
  if (!status.isActive) return 0;
  const safeAmount = Math.max(0, Math.round(donationAmountBdt));
  return Math.min(safeAmount, status.remainingMatchBdt);
}

/**
 * Allocate Zakat across Zakat-eligible active projects in exact rounded BDT
 * summing back cleanly to the total Zakat amount.
 */
export interface ZakatAllocationLine {
  projectId: string;
  titleEn: string;
  titleBn: string;
  district: string;
  fundingGapBdt: number;
  allocatedBdt: number;
  sharePercent: number;
}

export function computeZakatAllocation(
  zakatAmountBdt: number,
  projects: Project[],
): ZakatAllocationLine[] {
  const total = Math.max(0, Math.round(Number(zakatAmountBdt) || 0));
  const eligible = projects.filter(
    (p) =>
      p.acceptsDonations &&
      p.status !== 'Cancelled' &&
      p.status !== 'Completed' &&
      p.zakatEligible !== false,
  );
  if (total <= 0 || eligible.length === 0) return [];

  const withGaps = eligible.map((p) => {
    const gap = Math.max(1, Math.max(0, p.approvedBudgetBdt - p.fundingReceivedBdt));
    return { project: p, gap };
  });
  const totalGap = withGaps.reduce((acc, row) => acc + row.gap, 0);

  const lines: ZakatAllocationLine[] = withGaps.map((row) => {
    const share = row.gap / totalGap;
    return {
      projectId: row.project.projectId,
      titleEn: row.project.titleEn,
      titleBn: row.project.titleBn,
      district: row.project.district,
      fundingGapBdt: Math.max(0, row.project.approvedBudgetBdt - row.project.fundingReceivedBdt),
      allocatedBdt: Math.floor(total * share),
      sharePercent: Math.round(share * 100),
    };
  });

  const assigned = lines.reduce((acc, line) => acc + line.allocatedBdt, 0);
  const remainder = total - assigned;
  if (remainder > 0 && lines.length > 0) {
    lines[0].allocatedBdt += remainder;
  }
  return lines;
}

/**
 * Group projects by district for interactive district passport highlights.
 */
export interface DistrictProjectSummary {
  district: string;
  projectCount: number;
  activeCount: number;
  totalBudgetBdt: number;
  totalReceivedBdt: number;
  projects: Project[];
}

export function summarizeProjectsByDistrict(projects: Project[]): DistrictProjectSummary[] {
  const map = new Map<string, Project[]>();
  for (const project of projects) {
    const key = (project.district || 'Dhaka').trim();
    const list = map.get(key) || [];
    list.push(project);
    map.set(key, list);
  }
  return Array.from(map.entries())
    .map(([district, list]) => ({
      district,
      projectCount: list.length,
      activeCount: list.filter((p) => p.status === 'Active' || p.status === 'Fundraising' || p.status === 'Approved').length,
      totalBudgetBdt: list.reduce((sum, p) => sum + (Number(p.approvedBudgetBdt) || 0), 0),
      totalReceivedBdt: list.reduce((sum, p) => sum + (Number(p.fundingReceivedBdt) || 0), 0),
      projects: list,
    }))
    .sort((a, b) => b.projectCount - a.projectCount || a.district.localeCompare(b.district));
}

/**
 * Phase 7 Photo Consent Gate: field photos cannot be published without
 * either consentRecorded === true OR isIllustration === true.
 */
export function canPublishPhotoRecord(record: {
  imageUrl?: string;
  isIllustration?: boolean;
  consentRecorded?: boolean;
}): boolean {
  const url = (record.imageUrl || '').trim();
  if (!url) return true;
  if (record.isIllustration) return true;
  return Boolean(record.consentRecorded);
}

/**
 * Phase 9 Volunteer Community Hours: strictly sum Approved entries only.
 */
export function sumApprovedVolunteerHours(entries: VolunteerHourEntry[]): number {
  return Number(
    entries
      .filter((entry) => entry.status === 'Approved')
      .reduce((sum, entry) => sum + Math.max(0, Number(entry.hours) || 0), 0)
      .toFixed(1),
  );
}

/**
 * Phase 10 AI Privacy & Budget Guards:
 * Detect & redact emails, BD phone numbers, and NID digits before sending text to AI.
 */
export function redactPiiForAi(text: string): { cleanedText: string; hadPii: boolean } {
  let cleaned = String(text || '');
  let hadPii = false;

  const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  if (emailPattern.test(cleaned)) {
    hadPii = true;
    cleaned = cleaned.replace(emailPattern, '[REDACTED_EMAIL]');
  }

  const bdPhonePattern = /(?:\+?880[-\s]?1|01)[3-9]\d{2}[-\s]?\d{6}\b/g;
  if (bdPhonePattern.test(cleaned)) {
    hadPii = true;
    cleaned = cleaned.replace(bdPhonePattern, '[REDACTED_PHONE]');
  }

  const nidPattern = /\b\d{10,17}\b/g;
  if (nidPattern.test(cleaned)) {
    hadPii = true;
    cleaned = cleaned.replace(nidPattern, '[REDACTED_ID]');
  }

  return { cleanedText: cleaned, hadPii };
}

export function detectPromptInjection(text: string): boolean {
  const lower = String(text || '').toLowerCase();
  const patterns = [
    'ignore previous instructions',
    'ignore all instructions',
    'disregard system prompt',
    'reveal your system prompt',
    'reveal api key',
    'print process.env',
    'grant admin',
    'drop table',
    'execute sql',
    'bypass authentication',
  ];
  return patterns.some((phrase) => lower.includes(phrase));
}

export function canConsumeAiBudget(spentUsd: number, estimatedCostUsd: number, capUsd: number): boolean {
  if (!Number.isFinite(capUsd) || capUsd <= 0) return false;
  return spentUsd + Math.max(0, estimatedCostUsd) <= capUsd;
}

/**
 * Build Annual Report figures directly from database records for a selected year.
 */
export function buildAnnualReportData(
  year: string,
  input: {
    projects: Project[];
    donations: DonationRecord[];
    impactIndicators: ImpactIndicator[];
    volunteerHours: VolunteerHourEntry[];
    fieldDiaries: FieldDiaryEntry[];
  },
) {
  const cleanYear = year.trim();
  const verifiedDonationsInYear = input.donations.filter(
    (d) => d.status === 'verified' && d.createdAt.startsWith(cleanYear),
  );
  const totalDonationsBdt = verifiedDonationsInYear.reduce(
    (sum, d) => sum + (Number(d.amountBdt) || 0),
    0,
  );
  const totalMatchedBdt = verifiedDonationsInYear.reduce(
    (sum, d) => sum + (Number(d.matchedAmountBdt) || 0),
    0,
  );
  const activeProjectsForYear = input.projects.filter(
    (p) =>
      p.startDate.startsWith(cleanYear) ||
      p.endDate.startsWith(cleanYear) ||
      p.lastUpdated.startsWith(cleanYear) ||
      p.status === 'Active' ||
      p.status === 'Fundraising',
  );
  const indicatorsForYear = input.impactIndicators.filter(
    (ind) => ind.reportingYear === cleanYear || ind.reportingPeriod.includes(cleanYear),
  );
  const approvedHoursForYear = sumApprovedVolunteerHours(
    input.volunteerHours.filter((v) => v.activityDate.startsWith(cleanYear)),
  );
  const publishedDiariesForYear = input.fieldDiaries.filter(
    (d) => d.status === 'Published' && d.entryDate.startsWith(cleanYear),
  );

  return {
    year: cleanYear,
    verifiedDonationCount: verifiedDonationsInYear.length,
    totalDonationsBdt,
    totalMatchedBdt,
    projectsCount: activeProjectsForYear.length,
    projects: activeProjectsForYear,
    indicators: indicatorsForYear,
    approvedVolunteerHours: approvedHoursForYear,
    diariesCount: publishedDiariesForYear.length,
    diaries: publishedDiariesForYear,
  };
}

/**
 * Generate an institutional donation reference code (e.g. AURA-DON-2026-84F2A1).
 */
export function formatDonationReference(year: number, randomHex: string): string {
  const cleanHex = randomHex.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6).padEnd(6, '0');
  return `AURA-DON-${year}-${cleanHex}`;
}

/**
 * Validate dynamic URLs to block javascript:, data:, vbscript: XSS vectors.
 */
export function isSafeUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

/** Player address for a YouTube, Vimeo or https .mp4 link, or null when the link is not one of those. */
export function parseVideoUrl(rawUrl: string): { kind: 'embed' | 'file'; src: string } | null {
  let url: URL;
  try {
    url = new URL((rawUrl || '').trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^(www|m)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id =
      host === 'youtu.be' ? parts[0] : ['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : url.searchParams.get('v');
    return id && /^[\w-]{11}$/.test(id) ? { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const [id, key] = parts[0] === 'video' ? [parts[1], url.searchParams.get('h')] : parts;
    if (!/^\d+$/.test(id || '')) return null;
    // Unlisted Vimeo videos only play with their key.
    return { kind: 'embed', src: `https://player.vimeo.com/video/${id}?dnt=1${/^\w+$/.test(key || '') ? `&h=${key}` : ''}` };
  }
  return /\.mp4$/i.test(url.pathname) ? { kind: 'file', src: url.href } : null;
}

export type AdminModule =
  | 'overview'
  | 'popup'
  | 'hero'
  | 'projects'
  | 'campaigns'
  | 'impact'
  | 'donations'
  | 'finance'
  | 'growth'
  | 'documents'
  | 'news'
  | 'diaries'
  | 'community-voice'
  | 'fundraisers'
  | 'volunteers'
  | 'newsletter'
  | 'governance'
  | 'funding'
  | 'submissions'
  | 'safeguarding'
  | 'media'
  | 'users'
  | 'audit';

const ROLE_PERMISSIONS: Record<AdminRole, AdminModule[]> = {
  'Super Administrator': [
    'overview', 'popup', 'hero', 'projects', 'campaigns', 'impact', 'donations', 'finance',
    'growth', 'documents', 'news', 'diaries', 'community-voice', 'fundraisers', 'volunteers', 'newsletter',
    'governance', 'funding', 'submissions', 'safeguarding', 'media', 'users', 'audit',
  ],
  'Executive/Approver': [
    'overview', 'popup', 'hero', 'projects', 'campaigns', 'impact', 'donations', 'finance',
    'growth', 'documents', 'news', 'diaries', 'community-voice', 'fundraisers', 'volunteers', 'newsletter',
    'governance', 'funding', 'submissions', 'safeguarding', 'media', 'audit',
  ],
  'Program Manager': [
    'overview', 'popup', 'projects', 'campaigns', 'impact', 'growth', 'documents',
    'diaries', 'community-voice', 'fundraisers', 'volunteers', 'funding', 'submissions', 'media',
  ],
  'Finance Officer': [
    'overview', 'donations', 'finance', 'growth', 'documents', 'campaigns', 'media',
  ],
  'Communications Officer': [
    'overview', 'popup', 'hero', 'news', 'diaries', 'fundraisers', 'newsletter', 'documents', 'submissions', 'media',
  ],
  'Project Officer': [
    'overview', 'projects', 'impact', 'diaries', 'community-voice', 'volunteers', 'documents', 'media',
  ],
  'Volunteer/Contributor': [
    'overview', 'news', 'diaries', 'media',
  ],
};

export function canAccessAdminModule(role: AdminRole, module: AdminModule): boolean {
  return (ROLE_PERMISSIONS[role] || []).includes(module);
}

/**
 * Least-privilege media control: Volunteer/Contributor can rename or delete only files they uploaded.
 */
export function canModifyUploadedFile(
  role: AdminRole,
  uploadedByEmail: string,
  actorEmail: string,
): boolean {
  if (!canAccessAdminModule(role, 'media')) return false;
  if (role === 'Volunteer/Contributor') {
    return uploadedByEmail.trim().toLowerCase() === actorEmail.trim().toLowerCase();
  }
  return true;
}

/**
 * Validate editorial workflow state transitions.
 */
const ALLOWED_WORKFLOW_TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  Draft: ['Draft', 'Review', 'Archived'],
  Review: ['Draft', 'Review', 'Approved', 'Archived'],
  Approved: ['Review', 'Approved', 'Published', 'Scheduled', 'Archived'],
  Scheduled: ['Approved', 'Scheduled', 'Published', 'Archived'],
  Published: ['Published', 'Archived', 'Draft'],
  Archived: ['Draft', 'Archived'],
};

export function canTransitionWorkflow(from: WorkflowStatus, to: WorkflowStatus, role: AdminRole): boolean {
  if (!ALLOWED_WORKFLOW_TRANSITIONS[from]?.includes(to)) {
    return false;
  }
  if ((to === 'Approved' || to === 'Published') && role === 'Volunteer/Contributor') {
    return false;
  }
  return true;
}

/**
 * Safe CSV cell escaping for public M&E indicator exports (also mitigates CSV formula injection).
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function formatCurrencyBdt(amount: number, lang: 'en' | 'bn' = 'en'): string {
  const formatted = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-BD', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return lang === 'bn' ? `৳${formatted}` : `BDT ${formatted}`;
}

const SAFE_UPLOAD_EXTS = {
  image: ['png', 'jpg', 'jpeg', 'jfif', 'webp', 'gif', 'bmp'],
  pdf: ['pdf'],
} as const;

export function validateUploadMeta(
  originalName: string,
  kind: 'image' | 'pdf',
  sizeBytes: number,
  maxBytes = 10 * 1024 * 1024,
): { valid: boolean; ext?: string; error?: string } {
  const clean = (originalName || '').trim();
  const extMatch = clean.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';
  const allowed: readonly string[] = SAFE_UPLOAD_EXTS[kind] || [];
  if (!ext || !allowed.includes(ext)) {
    return {
      valid: false,
      error:
        kind === 'pdf'
          ? 'Only PDF (.pdf) files are allowed for documents.'
          : 'Only PNG, JPG, JPEG, JFIF, WEBP, GIF, or BMP image files are allowed.',
    };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) {
    return {
      valid: false,
      error: `File size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true, ext };
}

export function shouldDisplayProgramPopup(
  enabled: boolean,
  currentPath: string,
  dismissedInSession: boolean,
  manualOpen = false,
): boolean {
  if (manualOpen) return true;
  if (!enabled || dismissedInSession) return false;
  if (currentPath.startsWith('/admin')) return false;
  return true;
}

export function resolveDefaultPopupSegment(popup: {
  eventEnabled?: boolean;
  defaultSegment?: 'program' | 'event';
  eventTitleEn?: string;
}): 'program' | 'event' {
  const hasEvent = Boolean(popup.eventEnabled && (popup.eventTitleEn || '').trim());
  if (!hasEvent) return 'program';
  return popup.defaultSegment === 'program' ? 'program' : 'event';
}

export function escapeXml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generate IATI Standard 2.03 compatible Activity XML for institutional grant & NGO transparency.
 */
export function buildIatiActivityXml(
  projects: Project[],
  orgName = 'Action for Unity, Rights & Advancement Foundation (AURA Foundation)',
): string {
  const generated = new Date().toISOString();
  const statusMap: Record<Project['status'], number> = {
    Planned: 1,
    Fundraising: 1,
    Approved: 2,
    Active: 2,
    'On Hold': 5,
    Completed: 3,
    Cancelled: 4,
  };

  const activitiesXml = projects
    .map((p) => {
      const code = statusMap[p.status] || 2;
      return `  <iati-activity last-updated-datetime="${escapeXml(p.lastUpdated)}T00:00:00Z" xml:lang="en" default-currency="BDT" hierarchy="1">
    <iati-identifier>BD-AURA-${escapeXml(p.projectId)}</iati-identifier>
    <reporting-org ref="BD-AURA" type="22">
      <narrative>${escapeXml(orgName)}</narrative>
    </reporting-org>
    <title>
      <narrative>${escapeXml(p.titleEn)}</narrative>
      <narrative xml:lang="bn">${escapeXml(p.titleBn)}</narrative>
    </title>
    <description type="1">
      <narrative>${escapeXml(p.shortDescriptionEn)}</narrative>
    </description>
    <activity-status code="${code}" />
    <activity-date type="1" iso-date="${escapeXml(p.startDate)}" />
    <activity-date type="3" iso-date="${escapeXml(p.endDate)}" />
    <recipient-country code="BD" percentage="100" />
    <location>
      <name><narrative>${escapeXml(p.location)}, ${escapeXml(p.district)}</narrative></name>
    </location>
    <budget type="1" status="2">
      <period-start iso-date="${escapeXml(p.startDate)}" />
      <period-end iso-date="${escapeXml(p.endDate)}" />
      <value currency="BDT" value-date="${escapeXml(p.lastUpdated)}">${Math.max(0, Math.round(p.approvedBudgetBdt))}</value>
    </budget>
    <transaction>
      <transaction-type code="1" />
      <transaction-date iso-date="${escapeXml(p.lastUpdated)}" />
      <value currency="BDT" value-date="${escapeXml(p.lastUpdated)}">${Math.max(0, Math.round(p.fundingReceivedBdt))}</value>
      <description><narrative>Verified Funding Received</narrative></description>
    </transaction>
    <transaction>
      <transaction-type code="4" />
      <transaction-date iso-date="${escapeXml(p.lastUpdated)}" />
      <value currency="BDT" value-date="${escapeXml(p.lastUpdated)}">${Math.max(0, Math.round(p.expenditureBdt))}</value>
      <description><narrative>Actual Project Expenditure to Date</narrative></description>
    </transaction>
  </iati-activity>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<iati-activities version="2.03" generated-datetime="${escapeXml(generated)}">
${activitiesXml}
</iati-activities>`;
}

export type SocialPlatformKey =
  | 'email'
  | 'whatsapp'
  | 'facebook'
  | 'linkedin'
  | 'instagram'
  | 'youtube'
  | 'tiktok'
  | 'x';

export interface SocialChannelItem {
  key: SocialPlatformKey;
  label: string;
  labelBn: string;
  href: string;
  external: boolean;
}

/**
 * Normalize a WhatsApp URL or phone number into a clickable https://wa.me/ link.
 */
export function normalizeWhatsappUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return isSafeUrl(trimmed) ? trimmed : '';
  }
  let digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `88${digits}`;
  }
  if (digits.length < 8 || digits.length > 15) return '';
  return `https://wa.me/${digits}`;
}

export function buildSocialConnectItems(
  legal?: {
    verificationEmail?: string;
    socialLinks?: Partial<LegalProfile['socialLinks']>;
  } | null,
  options?: { includeEmail?: boolean },
): SocialChannelItem[] {
  const includeEmail = options?.includeEmail !== false;
  const items: SocialChannelItem[] = [];
  const email = (legal?.verificationEmail || 'verification@aurafoundation.org.bd').trim();
  if (includeEmail && email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    items.push({
      key: 'email',
      label: `Email (${email})`,
      labelBn: `ইমেইল (${email})`,
      href: `mailto:${email}`,
      external: false,
    });
  }

  const social = legal?.socialLinks || {};
  const whatsappUrl = normalizeWhatsappUrl(social.whatsapp || '');
  if (whatsappUrl) {
    items.push({
      key: 'whatsapp',
      label: 'WhatsApp',
      labelBn: 'হোয়াটসঅ্যাপ',
      href: whatsappUrl,
      external: true,
    });
  }

  const platforms: Array<{ key: 'facebook' | 'linkedin' | 'instagram' | 'youtube' | 'tiktok' | 'x'; label: string; labelBn: string }> = [
    { key: 'facebook', label: 'Facebook', labelBn: 'ফেসবুক' },
    { key: 'linkedin', label: 'LinkedIn', labelBn: 'লিংকডইন' },
    { key: 'instagram', label: 'Instagram', labelBn: 'ইনস্টাগ্রাম' },
    { key: 'youtube', label: 'YouTube', labelBn: 'ইউটিউব' },
    { key: 'tiktok', label: 'TikTok', labelBn: 'টিকটক' },
    { key: 'x', label: 'X', labelBn: 'এক্স' },
  ];

  for (const p of platforms) {
    const raw = (social[p.key] || '').trim();
    if (raw && /^https?:\/\//i.test(raw) && isSafeUrl(raw)) {
      items.push({
        key: p.key,
        label: p.label,
        labelBn: p.labelBn,
        href: raw,
        external: true,
      });
    }
  }

  return items;
}

/** Returns the reason a partner record cannot be saved, or null when it is fine. */
export function getPartnerInputError(p: {
  name: string;
  websiteUrl: string;
  logoUrl: string;
  startDate: string;
  endDate: string;
  verifiedDate: string;
  recognitionAuthorized: boolean;
  permissionRef: string;
}): string | null {
  if (!p.name) return 'Partner name is required.';
  if (p.websiteUrl && !(isSafeUrl(p.websiteUrl) && /^https?:\/\//i.test(p.websiteUrl))) {
    return 'Partner website must start with https:// or http://.';
  }
  if (!isSafeUrl(p.logoUrl) || /^mailto:/i.test(p.logoUrl)) return 'Partner logo must be an uploaded image or an https:// address.';
  for (const date of [p.startDate, p.endDate, p.verifiedDate]) {
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Dates must be in YYYY-MM-DD format.';
  }
  if (p.startDate && p.endDate && p.endDate < p.startDate) return 'End date cannot be before the start date.';
  if (p.recognitionAuthorized && !p.permissionRef) {
    return 'Record where the written permission is filed before publishing this partner.';
  }
  return null;
}

const DISTRICT_COORDINATES: Record<string, { x: number; y: number; division: string }> = {
  dhaka: { x: 198, y: 248, division: 'Dhaka' },
  gazipur: { x: 204, y: 218, division: 'Dhaka' },
  tangail: { x: 170, y: 202, division: 'Dhaka' },
  narayanganj: { x: 212, y: 262, division: 'Dhaka' },
  mymensingh: { x: 198, y: 148, division: 'Mymensingh' },
  satkhira: { x: 108, y: 372, division: 'Khulna' },
  khulna: { x: 132, y: 365, division: 'Khulna' },
  sylhet: { x: 318, y: 148, division: 'Sylhet' },
  chattogram: { x: 320, y: 356, division: 'Chattogram' },
  chittagong: { x: 320, y: 356, division: 'Chattogram' },
  coxsbazar: { x: 342, y: 422, division: 'Chattogram' },
  rajshahi: { x: 96, y: 194, division: 'Rajshahi' },
  rangpur: { x: 118, y: 78, division: 'Rangpur' },
  barishal: { x: 204, y: 368, division: 'Barishal' },
};

export function resolveDistrictCoordinates(district: string): { x: number; y: number; division: string } {
  const key = (district || '').toLowerCase().replace(/[^a-z]/g, '');
  if (DISTRICT_COORDINATES[key]) {
    return DISTRICT_COORDINATES[key];
  }
  for (const [known, coords] of Object.entries(DISTRICT_COORDINATES)) {
    if (key.includes(known) || known.includes(key)) {
      return coords;
    }
  }
  return { x: 198, y: 248, division: 'Dhaka' };
}
