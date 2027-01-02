export type Language = 'en' | 'bn';

export type CurrencyCode = 'BDT' | 'USD' | 'GBP';

export type HonoureeOccasion =
  | 'none'
  | 'eid'
  | 'pohela-boishakh'
  | 'birthday'
  | 'in-honour'
  | 'in-memory';

export type WorkflowStatus =
  | 'Draft'
  | 'Review'
  | 'Approved'
  | 'Published'
  | 'Scheduled'
  | 'Archived';

export type ProjectStatus =
  | 'Planned'
  | 'Fundraising'
  | 'Approved'
  | 'Active'
  | 'On Hold'
  | 'Completed'
  | 'Cancelled';

export type AdminRole =
  | 'Super Administrator'
  | 'Executive/Approver'
  | 'Program Manager'
  | 'Finance Officer'
  | 'Communications Officer'
  | 'Project Officer'
  | 'Volunteer/Contributor';

export interface PhotoPolicyMeta {
  photoPlace?: string;
  photoDate?: string;
  consentRecorded?: boolean;
  isIllustration?: boolean;
}

export interface HeroSlide extends PhotoPolicyMeta {
  id: string;
  headingEn: string;
  headingBn: string;
  descriptionEn: string;
  descriptionBn: string;
  imageUrl: string;
  imagePosition: 'center' | 'top' | 'bottom';
  primaryCtaLabelEn: string;
  primaryCtaLabelBn: string;
  primaryCtaHref: string;
  secondaryCtaLabelEn: string;
  secondaryCtaLabelBn: string;
  secondaryCtaHref: string;
  textAlignment: 'left' | 'center';
  overlayIntensity: number; // 0.35 to 0.85
  status: WorkflowStatus;
  displayOrder: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD or ''
  theme: string;
}

export interface ProjectActivity {
  id: string;
  title: string;
  completed: boolean;
  targetDate: string;
}

export interface ProjectUpdate {
  id: string;
  projectId: string;
  publishedAt: string;
  title: string;
  whatHappened: string;
  whereHappened: string;
  whoParticipated: string;
  objective: string;
  achieved: string;
  evidence: string;
  nextSteps: string;
  authorName: string;
  imageUrl?: string;
}

export interface Project extends PhotoPolicyMeta {
  projectId: string; // e.g., AURA-EDU-2027-001
  titleEn: string;
  titleBn: string;
  programArea: string;
  status: ProjectStatus;
  featured: boolean;
  location: string;
  district: string;
  startDate: string;
  endDate: string;
  shortDescriptionEn: string;
  shortDescriptionBn: string;
  problemStatement: string;
  objectives: string[];
  targetBeneficiaries: string;
  projectManager: string;
  implementingPartners: string;
  fundingSources: string;
  approvedBudgetBdt: number;
  fundingReceivedBdt: number;
  fundingCommittedBdt: number;
  fundingTransferredBdt: number;
  expenditureBdt: number;
  activities: ProjectActivity[];
  evaluationResults: string;
  imageUrl: string;
  lastUpdated: string;
  acceptsDonations: boolean;
  zakatEligible?: boolean;
}

export interface ProjectUnitCost {
  id: string;
  projectId: string;
  budgetLineLabel: string;
  unitAmountBdt: number;
  outcomeEn: string;
  outcomeBn: string;
  active: boolean;
  updatedAt: string;
}

export interface MatchingPledge {
  id: string;
  projectId: string | null;
  sponsorName: string;
  pledgeTitleEn: string;
  pledgeTitleBn: string;
  signedAgreementRef: string;
  signedDate: string;
  capBdt: number;
  matchedSoFarBdt: number;
  startDate: string;
  endDate: string;
  active: boolean;
  createdAt: string;
}

export interface ExchangeRatesConfig {
  usdToBdt: number;
  gbpToBdt: number;
  rateDate: string;
  sourceNote: string;
  internationalGatewayEnabled: boolean;
  recurringGatewayEnabled: boolean;
  updatedAt: string;
}

export interface Campaign {
  id: string;
  titleEn: string;
  titleBn: string;
  projectId: string;
  objectiveEn: string;
  objectiveBn: string;
  fundingTargetBdt: number;
  fundsReceivedBdt: number;
  fundsAllocatedBdt: number;
  fundsUtilizedBdt: number;
  deadline: string;
  isPriority: boolean;
  status: WorkflowStatus;
  lastFinancialUpdate: string;
}

export interface DonationRecord {
  id: string;
  referenceCode: string;
  idempotencyKey: string;
  donationType: 'one-time' | 'recurring';
  amount: number;
  currency: CurrencyCode;
  amountBdt: number;
  exchangeRateUsed?: number;
  allocationType: 'project' | 'general';
  projectId: string | null;
  campaignId: string | null;
  paymentMethod: string;
  status: 'pending' | 'verified' | 'failed' | 'refunded';
  isAnonymous: boolean;
  publicAcknowledgment: boolean;
  donorName: string;
  donorEmail: string;
  donorPhone?: string;
  isZakat?: boolean;
  occasion?: HonoureeOccasion;
  honoureeName?: string;
  honoureeEmail?: string;
  honoureeMessage?: string;
  certificateCode?: string;
  recurringCancelledAt?: string | null;
  matchedPledgeId?: string | null;
  matchedAmountBdt?: number;
  fundraiserSlug?: string | null;
  sandboxMode: boolean;
  createdAt: string;
  verifiedAt: string | null;
}

export interface PersonalFundraiser {
  id: string;
  slug: string;
  projectId: string;
  organizerName: string;
  organizerDistrict: string;
  titleEn: string;
  titleBn: string;
  storyEn: string;
  storyBn: string;
  goalBdt: number;
  raisedBdt: number;
  status: 'Pending Approval' | 'Approved' | 'Rejected' | 'Archived';
  moderationNotes?: string;
  createdAt: string;
  approvedAt: string | null;
}

export interface VolunteerHourEntry {
  id: string;
  volunteerName: string;
  volunteerEmail?: string;
  projectId: string | null;
  district: string;
  activityTitle: string;
  activityDate: string;
  hours: number;
  notes: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  createdAt: string;
  reviewedAt: string | null;
}

export interface FieldDiaryEntry extends PhotoPolicyMeta {
  id: string;
  projectId: string;
  entryDate: string;
  location: string;
  officerName: string;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  imageUrl: string;
  status: WorkflowStatus;
  aiAssistedDraft?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  consentDate: string;
  status: 'Pending' | 'Confirmed' | 'Unsubscribed';
  confirmedAt: string | null;
  unsubscribedAt: string | null;
}

export interface NewsletterIssue {
  id: string;
  monthLabel: string;
  subjectEn: string;
  subjectBn: string;
  projectUpdateId: string | null;
  projectUpdateSummaryEn: string;
  projectUpdateSummaryBn: string;
  financialSummaryEn: string;
  financialSummaryBn: string;
  status: 'Draft' | 'Sent';
  sentAt: string | null;
  recipientCount: number;
  createdAt: string;
}

export interface ImpactIndicator {
  id: string;
  programArea: string;
  projectId: string;
  district: string;
  reportingYear: string;
  beneficiaryGroup: string;
  indicatorType: 'Output' | 'Outcome';
  title: string;
  definition: string;
  unit: string;
  baseline: string;
  target: string;
  actualResult: string;
  reportingPeriod: string;
  dataSource: string;
  verificationMethod: string;
  verificationStatus: 'Verified' | 'Reporting in progress' | 'Baseline pending';
  responsibleOfficer: string;
  lastUpdated: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  category:
    | 'Annual Reports'
    | 'Activity Reports'
    | 'Financial Reports'
    | 'Audit Reports'
    | 'Project Proposals'
    | 'Research Papers'
    | 'Policy Documents'
    | 'Organizational Profile'
    | 'Registration Documents'
    | 'Press Releases';
  publicationDate: string;
  reportingPeriod: string;
  version: string;
  fileSize: string;
  language: 'English' | 'Bangla' | 'Bilingual';
  status: WorkflowStatus;
  summary: string;
  fileName: string;
  fileUrl?: string;
  confidential: boolean;
  projectId?: string;
  sha256?: string;
}

export interface PolicyItem {
  id: string;
  title: string;
  category: string;
  approvalStatus: 'Approved' | 'Pending Internal Board Approval' | 'Under Review';
  version: string;
  approvalDate?: string;
  lastUpdated: string;
  summary: string;
}

export interface NewsItem extends PhotoPolicyMeta {
  id: string;
  slug: string;
  contentType:
    | 'News'
    | 'Field Update'
    | 'Project Story'
    | 'Interview'
    | 'Campaign'
    | 'Press Release'
    | 'Photo Story'
    | 'Video'
    | 'Event';
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  bodyEn: string;
  bodyBn: string;
  location: string;
  publicationDate: string;
  author: string;
  relatedProjectId: string | null;
  imageUrl: string;
  seoTitle: string;
  seoDescription: string;
  status: WorkflowStatus;
}

export interface PartnerItem {
  id: string;
  name: string;
  category: string;
  recognitionAuthorized: boolean;
  description: string;
  websiteUrl: string;
  /** Date staff checked the partnership; empty until someone does. */
  verifiedDate: string;
  logoUrl: string;
  projectId: string | null;
  startDate: string;
  endDate: string;
  /** Where the partner's written permission is filed. Governance staff only, never sent to the public site. */
  permissionRef?: string;
}

export interface FundingOpportunity {
  id: string;
  title: string;
  donorType: 'Government' | 'Institutional Grant' | 'International NGO' | 'Corporate CSR' | 'Research Collaboration';
  organization: string;
  deadline: string;
  stage: 'Identified' | 'Eligibility Check' | 'Proposal Drafting' | 'Submitted' | 'Awarded' | 'Closed';
  focalOfficer: string;
  notes: string;
  updatedAt: string;
}

export interface SubmissionItem {
  id: string;
  trackingCode: string;
  formType:
    | 'volunteer'
    | 'professional-volunteer'
    | 'membership'
    | 'careers'
    | 'internship'
    | 'community'
    | 'partnership'
    | 'institutional-funding'
    | 'media'
    | 'verification'
    | 'contact';
  fullName: string;
  email: string;
  organization: string;
  district: string;
  subject: string;
  message: string;
  attachmentName?: string;
  consentGiven: boolean;
  status: 'New' | 'In Review' | 'Responded' | 'Archived';
  createdAt: string;
}

export interface SafeguardingReport {
  id: string;
  referenceCode: string;
  concernType: string;
  isAnonymous: boolean;
  reporterName: string;
  reporterContact: string;
  incidentLocation: string;
  incidentDate: string;
  description: string;
  status: 'Received' | 'Under Confidential Review' | 'Escalated' | 'Closed' | 'Archived';
  redacted?: boolean;
  createdAt: string;
}

export interface LegalProfile {
  fullRegisteredName: string;
  shortName: string;
  legalForm: string;
  registrationAuthority: string;
  registrationNumber: string;
  registrationDate: string;
  registeredOffice: string;
  operationalArea: string;
  ngoabStatus: string;
  taxExemptionStatus: string;
  auditStatus: string;
  governanceStructure: string;
  verificationEmail: string;
  generalPhone: string;
  lastUpdated: string;
  executiveCommittee: Array<{
    role: string;
    name: string;
    term: string;
    bio: string;
    photoUrl?: string;
    coiStatus?: 'Cleared' | 'Pending Declaration';
    coiDeclaredDate?: string;
  }>;
  socialLinks: {
    facebook: string;
    linkedin: string;
    instagram: string;
    youtube: string;
    whatsapp: string;
    tiktok?: string;
    x?: string;
  };
  paymentMethods: Array<{
    id: string;
    label: string;
    status: 'Sandbox Active' | 'Pending Provider Approval' | 'Bank Details Pending';
    description: string;
    enabled: boolean;
  }>;
  homepageNotice: string;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  mfaEnabled: boolean;
  totpEnabled?: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  prevHash?: string;
  entryHash?: string;
  createdAt: string;
}

export interface CommunityVerification {
  id: string;
  projectId: string;
  district: string;
  unionOrArea: string;
  deliveredAsStated: 'Yes' | 'Partially' | 'Concern Raised';
  rating: number;
  feedback: string;
  status: 'Pending Review' | 'Verified' | 'Flagged';
  moderatorNotes?: string;
  createdAt: string;
}

export interface FinancialBreakdown {
  fundsReceivedBdt: number;
  fundsCommittedBdt: number;
  fundsTransferredBdt: number;
  fundsSpentBdt: number;
  fundsRemainingBdt: number;
  adminOperationalBdt: number;
  programExpenditureBdt: number;
  reportingPeriod: string;
  auditStatus: string;
  lastUpdated: string;
}

export interface ProgramPopupConfig {
  enabled: boolean;
  badgeEn: string;
  badgeBn: string;
  titleEn: string;
  titleBn: string;
  programPeriod: string;
  descriptionEn: string;
  descriptionBn: string;
  imageUrl: string;
  projectId: string;
  primaryCtaLabelEn: string;
  primaryCtaLabelBn: string;
  primaryCtaHref: string;
  secondaryCtaLabelEn: string;
  secondaryCtaLabelBn: string;
  secondaryCtaHref: string;
  eventEnabled?: boolean;
  defaultSegment?: 'program' | 'event';
  eventBadgeEn?: string;
  eventBadgeBn?: string;
  eventTitleEn?: string;
  eventTitleBn?: string;
  eventDate?: string;
  eventTime?: string;
  eventVenueEn?: string;
  eventVenueBn?: string;
  eventSummaryEn?: string;
  eventSummaryBn?: string;
  eventCtaLabelEn?: string;
  eventCtaLabelBn?: string;
  eventCtaHref?: string;
  updatedAt: string;
}

export interface GalleryPhoto {
  id: string;
  imageUrl: string;
  captionEn: string;
  captionBn: string;
  photoPlace: string;
  photoDate: string;
}

export interface GalleryVideoItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: string;
  videoUrl: string;
  thumbnailUrl: string;
  location: string;
  recordedDate: string;
  descriptionEn: string;
  descriptionBn: string;
  status: WorkflowStatus;
}

export interface UploadedFileItem {
  id: string;
  fileName: string;
  originalName: string;
  fileType: 'image' | 'pdf';
  mimeType: string;
  sizeBytes: number;
  url: string;
  uploadedBy: string;
  createdAt: string;
}

export interface AiCitation {
  title: string;
  url: string;
  sourceType: 'page' | 'project' | 'diary' | 'policy' | 'document' | 'legal';
}

export interface BackupFile {
  file: string;
  sizeBytes: number;
  createdAt: string;
}

export interface BackupStatus {
  /** False when FIELD_ENCRYPTION_KEY is missing; no backups are made then. */
  keyConfigured: boolean;
  /** True when records live in a Cloud Storage bucket, which keeps its own older versions. */
  cloud: boolean;
  /** True when BACKUP_DIR points backups somewhere other than the data folder. */
  separateFolder: boolean;
  lastError: string | null;
  backups: BackupFile[];
}
