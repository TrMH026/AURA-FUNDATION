import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { canAccessAdminModule, formatCurrencyBdt, type AdminModule } from '../shared/auraLogic';
import type {
  AdminUser,
  AuditLogEntry,
  Campaign,
  CommunityVerification,
  DocumentItem,
  DonationRecord,
  ExchangeRatesConfig,
  FieldDiaryEntry,
  FinancialBreakdown,
  FundingOpportunity,
  HeroSlide,
  ImpactIndicator,
  LegalProfile,
  MatchingPledge,
  NewsItem,
  NewsletterIssue,
  NewsletterSubscriber,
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
} from '../shared/types';
import {
  CampaignsTab,
  HeroTab,
  ImpactIndicatorsTab,
  PopupTab,
  ProjectsAndUpdatesTab,
} from '../components/admin/AdminProgramsTabs';
import {
  DocumentsTab,
  FundingTab,
  GovernanceTab,
  MediaLibraryTab,
  NewsTab,
  UsersTab,
} from '../components/admin/AdminContentAndOpsTabs';
import {
  DonorGrowthTab,
  FieldDiariesTab,
  FundraisersModerationTab,
  NewsletterDigestTab,
  VolunteerHoursModerationTab,
} from '../components/admin/AdminGrowthAndCommunityTabs';

interface AdminDashboardData {
  user?: {
    id: string;
    email: string;
    fullName: string;
    role: AdminUser['role'];
    mfaVerified: boolean;
    totpEnabled?: boolean;
  };
  popup: ProgramPopupConfig;
  slides: HeroSlide[];
  projects: Project[];
  updates: ProjectUpdate[];
  campaigns: Campaign[];
  indicators: ImpactIndicator[];
  documents: DocumentItem[];
  policies: PolicyItem[];
  news: NewsItem[];
  partners: PartnerItem[];
  legal: LegalProfile;
  funding: FundingOpportunity[];
  submissions: SubmissionItem[];
  financial: FinancialBreakdown;
  exchangeRates: ExchangeRatesConfig;
  unitCosts: ProjectUnitCost[];
  matchingPledges: MatchingPledge[];
  fundraisers: PersonalFundraiser[];
  volunteerHours: VolunteerHourEntry[];
  fieldDiaries: FieldDiaryEntry[];
  communityVerifications?: CommunityVerification[];
  newsletterIssues: NewsletterIssue[];
  newsletterSubscribers?: NewsletterSubscriber[];
  aiBudget?: { spentUsd: number; capUsd: number };
  uploads?: UploadedFileItem[];
  donations?: DonationRecord[];
  safeguarding?: SafeguardingReport[];
  auditLogs?: AuditLogEntry[];
  auditIntegrity?: {
    valid: boolean;
    checkedCount: number;
    brokenLogId?: string;
  };
  users?: AdminUser[];
}

const ADMIN_TABS: Array<{ id: AdminModule; label: string }> = [
  { id: 'overview', label: 'Overview & Security' },
  { id: 'popup', label: 'Startup Program Popup' },
  { id: 'hero', label: 'Hero Slider' },
  { id: 'projects', label: 'Projects & Updates' },
  { id: 'campaigns', label: 'Campaigns' },
  { id: 'impact', label: 'Impact M&E Indicators' },
  { id: 'growth', label: 'Donor Growth & Rates' },
  { id: 'diaries', label: 'Field Diaries & AI Helper' },
  { id: 'fundraisers', label: 'P2P Fundraisers' },
  { id: 'volunteers', label: 'Volunteer Hours' },
  { id: 'community-voice', label: 'Community Voice' },
  { id: 'newsletter', label: 'Monthly Digest' },
  { id: 'documents', label: 'Documents & PDFs' },
  { id: 'news', label: 'News & Editorial' },
  { id: 'media', label: 'Media & PDF Library' },
  { id: 'donations', label: 'Donations & Ledger' },
  { id: 'governance', label: 'Legal, Policies & Partners' },
  { id: 'funding', label: 'Funding Tracker' },
  { id: 'submissions', label: 'Submissions Inbox' },
  { id: 'safeguarding', label: 'Safeguarding Inbox' },
  { id: 'users', label: 'Team & RBAC' },
  { id: 'audit', label: 'Audit Logs' },
];

export function AdminPage() {
  const { authToken, adminUser, setSession, logout, refreshBootstrap } = useApp();

  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    adminConfigured: boolean;
    setupCodeRequired: boolean;
  }>({ loading: true, adminConfigured: false, setupCodeRequired: false });

  // Login / First-run Claim form state
  const [email, setEmail] = useState('admin@aurafoundation.org.bd');
  const [fullName, setFullName] = useState('AURA Super Administrator');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [preferSignIn, setPreferSignIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Two-step MFA challenge state
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaEmail, setMfaEmail] = useState('');
  const [totpLoginCode, setTotpLoginCode] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminModule>('overview');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [legalDraft, setLegalDraft] = useState<LegalProfile | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Change password & TOTP 2FA setup state inside overview
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [showChangePw, setShowChangePw] = useState(false);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUri: string; qrSvg: string } | null>(null);
  const [totpConfirmCode, setTotpConfirmCode] = useState('');
  const [totpDisablePassword, setTotpDisablePassword] = useState('');
  const [totpBusy, setTotpBusy] = useState(false);
  const [moderatorNotesDraft, setModeratorNotesDraft] = useState<Record<string, string>>({});

  const [editingDonation, setEditingDonation] = useState<{
    id: string;
    donorName: string;
    amountBdt: number;
    allocationType: 'project' | 'general';
    projectId: string;
    status: string;
  } | null>(null);

  const parseApiResponse = async (res: Response): Promise<Record<string, unknown>> => {
    const raw = await res.text();
    if (res.status === 413) {
      throw new Error('File or payload is too large (maximum 10 MB per file).');
    }
    try {
      const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      return parsed;
    } catch {
      const trimmed = raw.trim();
      if (trimmed.startsWith('<!') || trimmed.startsWith('<html')) {
        throw new Error(`Server returned an unexpected HTML response (HTTP ${res.status}). Please refresh or check file size/session.`);
      }
      throw new Error(`Server returned invalid response (HTTP ${res.status}).`);
    }
  };

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      const json = await parseApiResponse(res);
      setAuthStatus({
        loading: false,
        adminConfigured: Boolean(json.adminConfigured),
        setupCodeRequired: Boolean(json.setupCodeRequired),
      });
    } catch {
      setAuthStatus({ loading: false, adminConfigured: true, setupCodeRequired: false });
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setSession(null, null);
        return;
      }
      const json = (await parseApiResponse(res)) as unknown as AdminDashboardData & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load administrator dashboard.');
      }
      setData(json);
      setLegalDraft(json.legal);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to load administrator dashboard.');
    }
  }, [authToken, setSession]);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    if (authToken) {
      loadDashboard();
    }
  }, [authToken, loadDashboard]);

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    setStatusMsg(null);
    setErrMsg(null);
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
        ...(options.headers || {}),
      },
    });
    if (res.status === 401) {
      setSession(null, null);
      throw new Error('Your administrator session expired. Please sign in again.');
    }
    const json = await parseApiResponse(res);
    if (!res.ok) {
      throw new Error(typeof json.error === 'string' ? json.error : 'Action failed.');
    }
    await loadDashboard();
    await refreshBootstrap();
    return json;
  };

  const uploadFileToServer = async (file: File, kind: 'image' | 'pdf'): Promise<UploadedFileItem> => {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('File size must be 10 MB or smaller.');
    }
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        originalName: file.name,
        kind,
        dataBase64,
      }),
    });
    if (res.status === 401) {
      setSession(null, null);
      throw new Error('Your administrator session expired. Please sign in again.');
    }
    const json = await parseApiResponse(res);
    if (!res.ok) {
      throw new Error(typeof json.error === 'string' ? json.error : 'File upload failed.');
    }
    await loadDashboard();
    return json.file as UploadedFileItem;
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match. Please enter the same password twice.');
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, fullName, password, setupCode }),
      });
      const json = await parseApiResponse(res);
      if (!res.ok) throw new Error(typeof json.error === 'string' ? json.error : 'Setup failed.');
      setSession(json.token as string, json.user as NonNullable<typeof adminUser>);
      setPassword('');
      setConfirmPassword('');
      await fetchAuthStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to claim admin account.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await parseApiResponse(res);
      if (!res.ok) throw new Error(typeof json.error === 'string' ? json.error : 'Sign-in failed.');
      if (json.mfaRequired && typeof json.mfaChallengeToken === 'string') {
        setMfaChallengeToken(json.mfaChallengeToken);
        setMfaEmail(typeof json.email === 'string' ? json.email : email);
        setTotpLoginCode('');
        setPassword('');
        return;
      }
      setSession(json.token as string, json.user as NonNullable<typeof adminUser>);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeToken) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/verify-mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfaChallengeToken, code: totpLoginCode.trim() }),
      });
      const json = await parseApiResponse(res);
      if (!res.ok) throw new Error(typeof json.error === 'string' ? json.error : '2FA verification failed.');
      setSession(json.token as string, json.user as NonNullable<typeof adminUser>);
      setMfaChallengeToken(null);
      setTotpLoginCode('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Two-factor verification failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  // --- UNAUTHENTICATED VIEW (LOADING / FIRST-RUN CLAIM / SIGN-IN) ---
  if (!authToken || !adminUser) {
    return (
      <div className="bg-[#F4F9F6] min-h-[75vh] py-16 px-4">
        <div className="max-w-md mx-auto bg-white border border-[#DCE8E2] rounded-lg p-6 sm:p-8 space-y-6">
          {authStatus.loading ? (
            <div className="py-8 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007F78] uppercase">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>AURA Administrator Control Panel</span>
              </div>
              <p className="text-sm text-[#536765]">Checking administrator setup status...</p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007F78] uppercase">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>AURA Administrator Control Panel</span>
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl text-[#153B3A]">
                  {!authStatus.adminConfigured && !preferSignIn
                    ? 'First-Run Super Administrator Setup'
                    : 'Authorized Staff Sign-In'}
                </h1>
                <p className="text-xs sm:text-sm text-[#536765] leading-relaxed">
                  {!authStatus.adminConfigured && !preferSignIn
                    ? 'No administrator password has been configured yet. Create your initial Super Administrator password below (at least 8 characters with letters and a number).'
                    : 'Sign in with your AURA Foundation administrator email and password. You can update your password inside the panel anytime.'}
                </p>
              </div>

              {mfaChallengeToken ? (
                <form onSubmit={handleVerifyMfa} className="space-y-4">
                  <div className="p-3 rounded-md bg-[#F4F9F6] border border-[#DCE8E2] text-xs text-[#153B3A]">
                    Authenticator App verification required for <strong>{mfaEmail}</strong>.
                  </div>
                  <div>
                    <label htmlFor="login-totp" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      6-Digit Authenticator Code *
                    </label>
                    <input
                      id="login-totp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      maxLength={8}
                      value={totpLoginCode}
                      onChange={(e) => setTotpLoginCode(e.target.value)}
                      placeholder="123456"
                      className="w-full px-3 py-2 text-base font-mono tracking-widest border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  {authError && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60"
                  >
                    {authBusy ? 'Checking Code...' : 'Verify 2FA & Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMfaChallengeToken(null);
                      setTotpLoginCode('');
                      setAuthError(null);
                    }}
                    className="w-full text-center text-xs text-[#007F78] hover:underline cursor-pointer"
                  >
                    Back to email &amp; password sign-in
                  </button>
                </form>
              ) : !authStatus.adminConfigured && !preferSignIn ? (
                <form onSubmit={handleClaimAdmin} className="space-y-4">
                  <div>
                    <label htmlFor="claim-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Administrator Full Name *
                    </label>
                    <input
                      id="claim-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Institutional Email *
                    </label>
                    <input
                      id="claim-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-pw" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Password (8+ chars, letters + number) *
                    </label>
                    <div className="relative">
                      <input
                        id="claim-pw"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-10 text-sm border border-[#DCE8E2] rounded-md"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#536765] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="claim-pw-confirm" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Confirm Password *
                    </label>
                    <input
                      id="claim-pw-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  {authStatus.setupCodeRequired && (
                    <div>
                      <label htmlFor="claim-code" className="block text-xs font-semibold text-[#153B3A] mb-1">
                        Setup Code *
                      </label>
                      <input
                        id="claim-code"
                        type="password"
                        required
                        autoComplete="off"
                        aria-describedby="claim-code-help"
                        value={setupCode}
                        onChange={(e) => setSetupCode(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                      />
                      <p id="claim-code-help" className="text-xs text-[#536765] mt-1">
                        The ADMIN_PASSCODE value set on the server.
                      </p>
                    </div>
                  )}
                  {authError && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60"
                  >
                    {authBusy ? 'Configuring Super Admin...' : 'Set Password & Open Admin Panel'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Institutional Email *
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="login-pw" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        id="login-pw"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-10 text-sm border border-[#DCE8E2] rounded-md"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#536765] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                  {authError && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60"
                  >
                    {authBusy ? 'Verifying...' : 'Sign In to Control Panel'}
                  </button>
                  {!authStatus.adminConfigured && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError(null);
                        setPreferSignIn(false);
                      }}
                      className="w-full text-center text-xs text-[#007F78] hover:underline cursor-pointer"
                    >
                      Set up initial Super Administrator password
                    </button>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // --- AUTHENTICATED RBAC CONTROL PANEL ---
  const visibleTabs = ADMIN_TABS.filter((t) => canAccessAdminModule(adminUser.role, t.id));
  const uploads = data?.uploads || [];

  return (
    <div className="bg-[#F4F9F6] min-h-screen">
      <div className="bg-white border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#007F78] uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>AURA Foundation CMS &amp; Governance Control Panel</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#153B3A] mt-1">
              Welcome, {adminUser.fullName}
            </h1>
            <p className="text-xs text-[#536765] mt-0.5">
              Role: <strong className="text-[#153B3A]">{adminUser.role}</strong> · {adminUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-white border border-[#DCE8E2] rounded-lg p-3 space-y-1">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setStatusMsg(null);
                setErrMsg(null);
              }}
              className={`w-full text-left px-3.5 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#007F78] text-white'
                  : 'text-[#153B3A] hover:bg-[#F4F9F6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </aside>

        {/* Active Admin Module */}
        <div className="lg:col-span-9 space-y-6">
          {statusMsg && (
            <div role="status" className="p-3.5 bg-white border border-[#42B86B] rounded-md text-xs font-medium text-[#153B3A]">
              {statusMsg}
            </div>
          )}
          {errMsg && (
            <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
              {errMsg}
            </div>
          )}

          {/* TAB: OVERVIEW & PASSWORD CHANGE */}
          {activeTab === 'overview' && data && (
            <div className="space-y-6">
              <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-6">
                <h2 className="font-serif text-2xl text-[#153B3A]">Institutional CMS Overview</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
                  <div className="p-4 border border-[#DCE8E2] rounded-md">
                    <div className="text-xs text-[#536765]">Hero Slides</div>
                    <div className="font-serif text-2xl text-[#153B3A] mt-1">{data.slides.length}</div>
                  </div>
                  <div className="p-4 border border-[#DCE8E2] rounded-md">
                    <div className="text-xs text-[#536765]">Registered Projects</div>
                    <div className="font-serif text-2xl text-[#153B3A] mt-1">{data.projects.length}</div>
                  </div>
                  <div className="p-4 border border-[#DCE8E2] rounded-md">
                    <div className="text-xs text-[#536765]">Documents &amp; PDFs</div>
                    <div className="font-serif text-2xl text-[#153B3A] mt-1">{data.documents.length}</div>
                  </div>
                  <div className="p-4 border border-[#DCE8E2] rounded-md">
                    <div className="text-xs text-[#536765]">Verified Funds</div>
                    <div className="font-serif text-xl text-[#007F78] mt-1">
                      {formatCurrencyBdt(data.financial.fundsReceivedBdt)}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-[#536765] leading-relaxed">
                  Every section of the public platform — Startup Program Popup, Hero Slider, Projects, Campaigns, M&amp;E Indicators, PDF Documents, Field News, Uploaded Photos, Legal Profile, Policies, and Partners — can be added, updated, or removed directly from this panel.
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setStatusMsg(null);
                  setErrMsg(null);
                  if (pwForm.newPassword !== pwForm.confirmNewPassword) {
                    setErrMsg('New passwords do not match.');
                    return;
                  }
                  try {
                    await adminFetch('/api/auth/change-password', {
                      method: 'POST',
                      body: JSON.stringify({
                        currentPassword: pwForm.currentPassword,
                        newPassword: pwForm.newPassword,
                      }),
                    });
                    setStatusMsg('Your administrator password has been updated.');
                    setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
                  } catch (err) {
                    setErrMsg(err instanceof Error ? err.message : 'Password change failed.');
                  }
                }}
                className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-xl text-[#153B3A]">Change My Login Password</h3>
                  <button
                    type="button"
                    onClick={() => setShowChangePw(!showChangePw)}
                    className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
                  >
                    {showChangePw ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type={showChangePw ? 'text' : 'password'}
                    required
                    placeholder="Current Password *"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                  <input
                    type={showChangePw ? 'text' : 'password'}
                    required
                    minLength={8}
                    placeholder="New Password (8+ chars, letter+digit)"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                  <input
                    type={showChangePw ? 'text' : 'password'}
                    required
                    minLength={8}
                    placeholder="Confirm New Password"
                    value={pwForm.confirmNewPassword}
                    onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
                    className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
                >
                  Update Password
                </button>
              </form>

              {/* Two-Factor Authentication (TOTP Authenticator App) */}
              <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl text-[#153B3A]">
                      Two-Factor Authentication (Authenticator App / TOTP)
                    </h3>
                    <p className="text-xs text-[#536765] mt-0.5">
                      Protects staff sign-in with RFC 6238 time-based 6-digit verification codes and progressive failed-login lockout.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-xs font-mono font-semibold rounded border ${
                      data.user?.totpEnabled ?? adminUser.totpEnabled
                        ? 'bg-[#F4F9F6] text-[#007F78] border-[#42B86B]'
                        : 'bg-[#F4F9F6] text-[#536765] border-[#DCE8E2]'
                    }`}
                  >
                    {data.user?.totpEnabled ?? adminUser.totpEnabled ? '2FA Enabled' : '2FA Not Configured'}
                  </span>
                </div>

                {data.user?.totpEnabled ?? adminUser.totpEnabled ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setTotpBusy(true);
                      setStatusMsg(null);
                      setErrMsg(null);
                      try {
                        await adminFetch('/api/auth/totp/disable', {
                          method: 'POST',
                          body: JSON.stringify({ password: totpDisablePassword }),
                        });
                        setSession(authToken, { ...adminUser, totpEnabled: false });
                        setTotpDisablePassword('');
                        setStatusMsg('Two-factor authentication has been disabled for your account.');
                      } catch (err) {
                        setErrMsg(err instanceof Error ? err.message : 'Unable to disable 2FA.');
                      } finally {
                        setTotpBusy(false);
                      }
                    }}
                    className="flex flex-wrap items-center gap-3 pt-1"
                  >
                    <input
                      type="password"
                      required
                      placeholder="Confirm Current Password to Disable 2FA"
                      value={totpDisablePassword}
                      onChange={(e) => setTotpDisablePassword(e.target.value)}
                      className="px-3 py-2 text-xs border border-[#DCE8E2] rounded-md w-72"
                    />
                    <button
                      type="submit"
                      disabled={totpBusy}
                      className="px-4 py-2 text-xs font-semibold text-red-700 bg-white border border-red-300 hover:bg-red-50 rounded-md cursor-pointer"
                    >
                      {totpBusy ? 'Updating...' : 'Disable 2FA'}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    {!totpSetup ? (
                      <button
                        type="button"
                        disabled={totpBusy}
                        onClick={async () => {
                          setTotpBusy(true);
                          setStatusMsg(null);
                          setErrMsg(null);
                          try {
                            const json = await adminFetch('/api/auth/totp/setup', { method: 'POST' });
                            setTotpSetup({
                              secret: String(json.secret || ''),
                              otpauthUri: String(json.otpauthUri || ''),
                              qrSvg: String(json.qrSvg || ''),
                            });
                          } catch (err) {
                            setErrMsg(err instanceof Error ? err.message : 'Could not start TOTP setup.');
                          } finally {
                            setTotpBusy(false);
                          }
                        }}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
                      >
                        {totpBusy ? 'Generating Secret...' : 'Set Up Authenticator App (2FA)'}
                      </button>
                    ) : (
                      <div className="p-4 border border-[#007F78] rounded-md bg-[#F4F9F6] space-y-4">
                        <div className="flex flex-col sm:flex-row gap-5 items-start">
                          <img
                            src={`data:image/svg+xml;utf8,${encodeURIComponent(totpSetup.qrSvg)}`}
                            alt="Authenticator App TOTP QR Code"
                            className="w-36 h-36 bg-white p-1.5 rounded border border-[#DCE8E2] shrink-0"
                          />
                          <div className="space-y-2 text-xs text-[#153B3A]">
                            <p className="font-semibold">
                              1. Scan this QR code in Google Authenticator, Authy, or 1Password (or enter the manual key below):
                            </p>
                            <div className="p-2 bg-white border border-[#DCE8E2] rounded font-mono break-all select-all">
                              {totpSetup.secret}
                            </div>
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                setTotpBusy(true);
                                setStatusMsg(null);
                                setErrMsg(null);
                                try {
                                  await adminFetch('/api/auth/totp/confirm', {
                                    method: 'POST',
                                    body: JSON.stringify({ code: totpConfirmCode.trim() }),
                                  });
                                  setSession(authToken, { ...adminUser, totpEnabled: true });
                                  setTotpSetup(null);
                                  setTotpConfirmCode('');
                                  setStatusMsg('Authenticator App 2FA is now active on your account.');
                                } catch (err) {
                                  setErrMsg(err instanceof Error ? err.message : 'Code verification failed.');
                                } finally {
                                  setTotpBusy(false);
                                }
                              }}
                              className="flex flex-wrap items-center gap-2 pt-1"
                            >
                              <input
                                type="text"
                                inputMode="numeric"
                                required
                                maxLength={8}
                                placeholder="Enter 6-digit code"
                                value={totpConfirmCode}
                                onChange={(e) => setTotpConfirmCode(e.target.value)}
                                className="px-3 py-2 text-xs font-mono bg-white border border-[#DCE8E2] rounded-md w-44"
                              />
                              <button
                                type="submit"
                                disabled={totpBusy}
                                className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
                              >
                                {totpBusy ? 'Verifying...' : 'Confirm & Enable 2FA'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setTotpSetup(null);
                                  setTotpConfirmCode('');
                                }}
                                className="px-3 py-2 text-xs text-[#536765] hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </form>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: STARTUP PROGRAM POPUP */}
          {activeTab === 'popup' && data && (
            <PopupTab
              popup={data.popup}
              projects={data.projects}
              adminFetch={adminFetch}
              onUploadFile={uploadFileToServer}
              uploads={uploads}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: HERO SLIDER */}
          {activeTab === 'hero' && data && (
            <HeroTab
              slides={data.slides}
              adminFetch={adminFetch}
              onUploadFile={uploadFileToServer}
              uploads={uploads}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: PROJECTS & 8-POINT UPDATES */}
          {activeTab === 'projects' && data && (
            <ProjectsAndUpdatesTab
              projects={data.projects}
              updates={data.updates}
              adminFetch={adminFetch}
              onUploadFile={uploadFileToServer}
              uploads={uploads}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: CAMPAIGNS */}
          {activeTab === 'campaigns' && data && (
            <CampaignsTab
              campaigns={data.campaigns}
              projects={data.projects}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: IMPACT INDICATORS */}
          {activeTab === 'impact' && data && (
            <ImpactIndicatorsTab
              indicators={data.indicators}
              projects={data.projects}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: DONOR GROWTH, RATES, UNIT COSTS & SIGNED MATCHING PLEDGES */}
          {activeTab === 'growth' && data && (
            <DonorGrowthTab
              exchangeRates={data.exchangeRates}
              unitCosts={data.unitCosts || []}
              matchingPledges={data.matchingPledges || []}
              projects={data.projects}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: FIELD DIARIES & STAFF AI WRITING HELPER */}
          {activeTab === 'diaries' && data && (
            <FieldDiariesTab
              diaries={data.fieldDiaries || []}
              projects={data.projects}
              aiBudget={data.aiBudget || { spentUsd: 0, capUsd: 5 }}
              adminFetch={adminFetch}
              onUploadFile={uploadFileToServer}
              uploads={uploads}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: PERSONAL FUNDRAISERS MODERATION */}
          {activeTab === 'fundraisers' && data && (
            <FundraisersModerationTab
              fundraisers={data.fundraisers || []}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: VOLUNTEER HOURS MODERATION */}
          {activeTab === 'volunteers' && data && (
            <VolunteerHoursModerationTab
              volunteerHours={data.volunteerHours || []}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: COMMUNITY VOICE MODERATION */}
          {activeTab === 'community-voice' && data && (
            <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
              <div>
                <h2 className="font-serif text-2xl text-[#153B3A]">
                  Community Voice &amp; Beneficiary Verification Moderation
                </h2>
                <p className="text-xs text-[#536765] mt-1">
                  Local delivery observations contain zero reporter contact PII. Verify genuine field feedback before publishing on project passports.
                </p>
              </div>
              {!data.communityVerifications || data.communityVerifications.length === 0 ? (
                <p className="text-sm text-[#536765]">No community verification observations submitted yet.</p>
              ) : (
                <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
                  {data.communityVerifications.map((cv) => (
                    <div key={cv.id} className="p-4 space-y-2.5 text-xs sm:text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          <span className="font-semibold text-[#007F78]">{cv.projectId}</span>
                          <span>·</span>
                          <span>{cv.district} ({cv.unionOrArea})</span>
                          <span>·</span>
                          <span className="font-semibold text-[#153B3A]">
                            Delivery: {cv.deliveredAsStated} ({cv.rating}/5)
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <select
                            aria-label={`Verification status for ${cv.id}`}
                            value={cv.status}
                            onChange={async (e) => {
                              try {
                                await adminFetch(`/api/admin/community-verifications/${encodeURIComponent(cv.id)}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({
                                    status: e.target.value,
                                    moderatorNotes: moderatorNotesDraft[cv.id] ?? cv.moderatorNotes ?? '',
                                  }),
                                });
                                setStatusMsg(`Updated community observation ${cv.id} to ${e.target.value}.`);
                              } catch (err) {
                                setErrMsg(err instanceof Error ? err.message : 'Moderation failed.');
                              }
                            }}
                            className="px-2 py-1 text-xs border border-[#DCE8E2] rounded bg-white"
                          >
                            <option value="Pending Review">Pending Review</option>
                            <option value="Verified">Verified</option>
                            <option value="Flagged">Flagged</option>
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await adminFetch(`/api/admin/community-verifications/${encodeURIComponent(cv.id)}`, {
                                  method: 'DELETE',
                                });
                                setStatusMsg(`Deleted community observation ${cv.id}.`);
                              } catch (err) {
                                setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                              }
                            }}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="text-[#153B3A]">{cv.feedback}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="Optional public moderator verification note..."
                          value={moderatorNotesDraft[cv.id] ?? cv.moderatorNotes ?? ''}
                          onChange={(e) =>
                            setModeratorNotesDraft((prev) => ({ ...prev, [cv.id]: e.target.value }))
                          }
                          className="flex-1 min-w-[200px] px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await adminFetch(`/api/admin/community-verifications/${encodeURIComponent(cv.id)}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: cv.status,
                                  moderatorNotes: moderatorNotesDraft[cv.id] ?? cv.moderatorNotes ?? '',
                                }),
                              });
                              setStatusMsg(`Saved moderator note for ${cv.id}.`);
                            } catch (err) {
                              setErrMsg(err instanceof Error ? err.message : 'Could not save note.');
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold bg-[#F4F9F6] border border-[#DCE8E2] hover:border-[#007F78] text-[#153B3A] rounded cursor-pointer"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: DOUBLE OPT-IN MONTHLY NEWSLETTER DIGEST */}
          {activeTab === 'newsletter' && data && (
            <NewsletterDigestTab
              subscribers={data.newsletterSubscribers || []}
              issues={data.newsletterIssues || []}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: DOCUMENTS & PDFS */}
          {activeTab === 'documents' && data && (
            <DocumentsTab
              documents={data.documents}
              projects={data.projects}
              adminFetch={adminFetch}
              onUploadFile={uploadFileToServer}
              uploads={uploads}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: NEWS & EDITORIAL */}
          {activeTab === 'news' && data && (
            <NewsTab
              news={data.news}
              projects={data.projects}
              adminFetch={adminFetch}
              onUploadFile={uploadFileToServer}
              uploads={uploads}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: MEDIA & PDF LIBRARY */}
          {activeTab === 'media' && data && (
            <MediaLibraryTab
              uploads={uploads}
              onUploadFile={uploadFileToServer}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: DONATIONS & LEDGER */}
          {activeTab === 'donations' && data && (
            <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#153B3A]">
                Donation Transactions &amp; Accounting Reconciliation
              </h2>
              {!data.donations || data.donations.length === 0 ? (
                <p className="text-sm text-[#536765]">No donation transactions logged yet.</p>
              ) : (
                <div className="overflow-x-auto border border-[#DCE8E2] rounded-md">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
                      <tr>
                        <th className="p-3">Reference</th>
                        <th className="p-3">Donor</th>
                        <th className="p-3">Allocation</th>
                        <th className="p-3 text-right">Amount (BDT)</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE8E2]">
                      {data.donations.map((d) => (
                        <tr key={d.id}>
                          <td className="p-3 font-mono text-[#007F78]">{d.referenceCode}</td>
                          <td className="p-3">
                            <div>{d.isAnonymous ? 'Anonymous' : d.donorName}</div>
                            <div className="text-[#536765]">{d.donorEmail}</div>
                          </td>
                          <td className="p-3">{d.projectId || 'General Fund'}</td>
                          <td className="p-3 text-right font-semibold">{formatCurrencyBdt(d.amountBdt)}</td>
                          <td className="p-3">
                            <select
                              aria-label={`Status for ${d.referenceCode}`}
                              value={d.status}
                              onChange={async (e) => {
                                try {
                                  await adminFetch(`/api/admin/donations/${encodeURIComponent(d.id)}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ status: e.target.value }),
                                  });
                                  setStatusMsg(`Updated donation ${d.referenceCode} status.`);
                                } catch (err) {
                                  setErrMsg(err instanceof Error ? err.message : 'Status update failed.');
                                }
                              }}
                              className="px-2 py-1 text-xs border border-[#DCE8E2] rounded bg-white"
                            >
                              <option value="pending">pending</option>
                              <option value="verified">verified</option>
                              <option value="failed">failed</option>
                              <option value="refunded">refunded</option>
                            </select>
                          </td>
                          <td className="p-3 space-x-3">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingDonation({
                                  id: d.id,
                                  donorName: d.donorName,
                                  amountBdt: d.amountBdt,
                                  allocationType: d.allocationType,
                                  projectId: d.projectId || '',
                                  status: d.status,
                                })
                              }
                              className="text-[#007F78] hover:underline font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminFetch(`/api/admin/donations/${encodeURIComponent(d.id)}`, {
                                    method: 'DELETE',
                                  });
                                  setStatusMsg(`Deleted donation ${d.referenceCode}.`);
                                } catch (err) {
                                  setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                                }
                              }}
                              className="text-red-700 hover:underline font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {editingDonation && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await adminFetch(`/api/admin/donations/${encodeURIComponent(editingDonation.id)}`, {
                        method: 'PATCH',
                        body: JSON.stringify(editingDonation),
                      });
                      setStatusMsg('Updated donation record and reconciled ledger.');
                      setEditingDonation(null);
                    } catch (err) {
                      setErrMsg(err instanceof Error ? err.message : 'Donation update failed.');
                    }
                  }}
                  className="p-4 border-2 border-[#007F78] rounded-md bg-[#F4F9F6] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg text-[#153B3A]">Edit Donation Record</h3>
                    <button
                      type="button"
                      onClick={() => setEditingDonation(null)}
                      className="text-xs text-[#536765] hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <input
                      required
                      placeholder="Donor Name"
                      value={editingDonation.donorName}
                      onChange={(e) => setEditingDonation({ ...editingDonation, donorName: e.target.value })}
                      className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Amount (BDT)"
                      value={editingDonation.amountBdt}
                      onChange={(e) => setEditingDonation({ ...editingDonation, amountBdt: Number(e.target.value) || 0 })}
                      className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
                    />
                    <select
                      aria-label="Donation Allocation"
                      value={editingDonation.allocationType === 'project' ? editingDonation.projectId : 'general'}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditingDonation({
                          ...editingDonation,
                          allocationType: val === 'general' ? 'general' : 'project',
                          projectId: val === 'general' ? '' : val,
                        });
                      }}
                      className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
                    >
                      <option value="general">General Fund</option>
                      {data.projects.map((p) => (
                        <option key={p.projectId} value={p.projectId}>
                          {p.projectId}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Donation Status"
                      value={editingDonation.status}
                      onChange={(e) => setEditingDonation({ ...editingDonation, status: e.target.value })}
                      className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
                    >
                      <option value="pending">pending</option>
                      <option value="verified">verified</option>
                      <option value="failed">failed</option>
                      <option value="refunded">refunded</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] rounded cursor-pointer"
                  >
                    Save Donation Changes
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB: GOVERNANCE, LEGAL IDENTITY, POLICIES & PARTNERS */}
          {activeTab === 'governance' && data && legalDraft && (
            <GovernanceTab
              legalDraft={legalDraft}
              setLegalDraft={setLegalDraft}
              policies={data.policies}
              partners={data.partners}
              projects={data.projects}
              uploads={uploads}
              uploadFileToServer={uploadFileToServer}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: FUNDING OPPORTUNITY TRACKER */}
          {activeTab === 'funding' && data && (
            <FundingTab
              funding={data.funding}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: PUBLIC SUBMISSIONS INBOX */}
          {activeTab === 'submissions' && data && (
            <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#153B3A]">
                Volunteer, Partnership &amp; Verification Submissions
              </h2>
              {data.submissions.length === 0 ? (
                <p className="text-sm text-[#536765]">No public submissions logged yet.</p>
              ) : (
                <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
                  {data.submissions.map((s) => (
                    <div key={s.id} className="p-4 space-y-2 text-xs sm:text-sm">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-mono text-[#007F78] font-semibold">
                          {s.trackingCode} · {s.formType}
                        </span>
                        <div className="flex items-center gap-3">
                          <select
                            aria-label={`Status for ${s.trackingCode}`}
                            value={s.status}
                            onChange={async (e) => {
                              await adminFetch(`/api/admin/submissions/${encodeURIComponent(s.id)}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: e.target.value }),
                              });
                              setStatusMsg(`Updated submission ${s.trackingCode}.`);
                            }}
                            className="px-2 py-1 text-xs border border-[#DCE8E2] rounded bg-white"
                          >
                            <option value="New">New</option>
                            <option value="In Review">In Review</option>
                            <option value="Responded">Responded</option>
                            <option value="Archived">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminFetch(`/api/admin/submissions/${encodeURIComponent(s.id)}`, {
                                method: 'DELETE',
                              });
                              setStatusMsg(`Deleted submission ${s.trackingCode}.`);
                            }}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <div className="font-semibold text-[#153B3A]">
                        {s.fullName} ({s.email}) {s.organization ? `— ${s.organization}` : ''}
                      </div>
                      <p className="text-[#536765]">{s.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: CONFIDENTIAL SAFEGUARDING INBOX */}
          {activeTab === 'safeguarding' && data && (
            <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#153B3A]">
                Confidential Safeguarding &amp; Whistleblowing Inbox
              </h2>
              <p className="text-xs text-[#536765]">
                Encrypted at rest (AES-256-GCM) and restricted strictly to Super Administrator and Executive/Approver roles. Records cannot be permanently deleted—use <strong>Redact PII &amp; Archive</strong> to preserve whistleblower accountability while stripping reporter identity.
              </p>
              {!data.safeguarding || data.safeguarding.length === 0 ? (
                <p className="text-sm text-[#536765]">No confidential reports logged.</p>
              ) : (
                <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
                  {data.safeguarding.map((r) => (
                    <div key={r.id} className="p-4 space-y-2 text-xs sm:text-sm">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-[#007F78]">
                            {r.referenceCode} · {r.concernType}
                          </span>
                          {r.redacted && (
                            <span className="px-2 py-0.5 text-[11px] font-mono bg-[#F4F9F6] border border-[#DCE8E2] text-[#536765] rounded">
                              [PII Redacted]
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <select
                            aria-label={`Case status for ${r.referenceCode}`}
                            value={r.status}
                            onChange={async (e) => {
                              try {
                                await adminFetch(`/api/admin/safeguarding/${encodeURIComponent(r.id)}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                setStatusMsg(`Updated case ${r.referenceCode}.`);
                              } catch (err) {
                                setErrMsg(err instanceof Error ? err.message : 'Status update failed.');
                              }
                            }}
                            className="px-2 py-1 text-xs border border-[#DCE8E2] rounded bg-white"
                          >
                            <option value="Received">Received</option>
                            <option value="Under Confidential Review">Under Confidential Review</option>
                            <option value="Escalated">Escalated</option>
                            <option value="Closed">Closed</option>
                            <option value="Archived">Archived</option>
                          </select>
                          {!r.redacted && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminFetch(`/api/admin/safeguarding/${encodeURIComponent(r.id)}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ redactPii: true, status: 'Archived' }),
                                  });
                                  setStatusMsg(`Redacted reporter identity and archived case ${r.referenceCode}.`);
                                } catch (err) {
                                  setErrMsg(err instanceof Error ? err.message : 'Redaction failed.');
                                }
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-[#153B3A] bg-[#F4F9F6] border border-[#DCE8E2] hover:border-[#007F78] rounded cursor-pointer"
                            >
                              Redact PII &amp; Archive
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-[#536765]">
                        Reporter: {r.isAnonymous ? 'Anonymous' : `${r.reporterName} (${r.reporterContact})`} · Location: {r.incidentLocation}
                      </div>
                      <p className="text-[#153B3A]">{r.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: TEAM & RBAC */}
          {activeTab === 'users' && data && (
            <UsersTab
              users={data.users || []}
              currentUserId={adminUser.id}
              adminFetch={adminFetch}
              setStatusMsg={setStatusMsg}
              setErrMsg={setErrMsg}
            />
          )}

          {/* TAB: IMMUTABLE HASH-CHAINED AUDIT LOGS */}
          {activeTab === 'audit' && data && (
            <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl text-[#153B3A]">Administrative Audit Logs (Tamper-Evident)</h2>
                {data.auditIntegrity && (
                  <div
                    role="status"
                    className={`px-3 py-1.5 text-xs font-mono font-semibold rounded border ${
                      data.auditIntegrity.valid
                        ? 'bg-[#F4F9F6] text-[#007F78] border-[#42B86B]'
                        : 'bg-red-50 text-red-800 border-red-300'
                    }`}
                  >
                    {data.auditIntegrity.valid
                      ? `SHA-256 Chain Verified (${data.auditIntegrity.checkedCount} records)`
                      : `Integrity Alert: Broken chain at ${data.auditIntegrity.brokenLogId}`}
                  </div>
                )}
              </div>
              <div className="overflow-x-auto border border-[#DCE8E2] rounded-md">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
                    <tr>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">Actor &amp; Role</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Summary</th>
                      <th className="p-3">SHA-256 Hash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE8E2]">
                    {(data.auditLogs || []).map((log) => (
                      <tr key={log.id}>
                        <td className="p-3 font-mono text-[#536765] whitespace-nowrap">
                          {log.createdAt.slice(0, 19).replace('T', ' ')}
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-[#153B3A]">{log.actorEmail}</div>
                          <div className="text-[#536765]">{log.actorRole}</div>
                        </td>
                        <td className="p-3 font-mono text-[#007F78]">{log.action}</td>
                        <td className="p-3 text-[#153B3A]">{log.summary}</td>
                        <td className="p-3 font-mono text-[11px] text-[#536765]">
                          {log.entryHash ? `${log.entryHash.slice(0, 12)}…` : 'Legacy'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
