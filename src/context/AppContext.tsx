import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AdminRole,
  Campaign,
  CommunityVerification,
  DocumentItem,
  ExchangeRatesConfig,
  FieldDiaryEntry,
  FinancialBreakdown,
  GalleryVideoItem,
  HeroSlide,
  ImpactIndicator,
  Language,
  LegalProfile,
  MatchingPledge,
  NewsItem,
  GalleryPhoto,
  PartnerItem,
  PersonalFundraiser,
  PolicyItem,
  ProgramPopupConfig,
  Project,
  ProjectUnitCost,
  ProjectUpdate,
  VolunteerHourEntry,
} from '../shared/types';

export interface PublicProject extends Project {
  verifiedProgressPercent: number | null;
}

export interface BootstrapData {
  slides: HeroSlide[];
  projects: PublicProject[];
  updates: ProjectUpdate[];
  campaigns: Campaign[];
  financial: FinancialBreakdown;
  indicators: ImpactIndicator[];
  documents: DocumentItem[];
  policies: PolicyItem[];
  news: NewsItem[];
  partners: PartnerItem[];
  gallery: GalleryPhoto[];
  legal: LegalProfile;
  popup: ProgramPopupConfig;
  exchangeRates: ExchangeRatesConfig;
  unitCosts: ProjectUnitCost[];
  matchingPledges: MatchingPledge[];
  fundraisers: PersonalFundraiser[];
  volunteerLogs: VolunteerHourEntry[];
  fieldDiaries: FieldDiaryEntry[];
  videos?: GalleryVideoItem[];
  communityVerifications?: CommunityVerification[];
  verifiedSummary: {
    activeOrFundraisingProjects: number;
    plannedProjects: number;
    completedProjects: number;
    volunteerRegistrationsLogged: number;
    approvedVolunteerHours: number;
    fundsReceivedBdt: number;
    fundsUtilizedBdt: number;
    lastUpdated: string;
  };
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  mfaVerified: boolean;
  totpEnabled?: boolean;
}

interface AppContextValue {
  path: string;
  search: string;
  navigate: (to: string) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  bootstrap: BootstrapData | null;
  loading: boolean;
  error: string | null;
  refreshBootstrap: () => Promise<void>;
  authToken: string | null;
  adminUser: SessionUser | null;
  setSession: (token: string | null, user: SessionUser | null) => void;
  logout: () => Promise<void>;
  qaOpen: boolean;
  setQaOpen: (open: boolean) => void;
  popupManualOpen: boolean;
  popupPreferredSegment: 'event' | 'program' | null;
  popupDismissalResetTick: number;
  openProgramPopup: (segment?: 'event' | 'program') => void;
  closeManualProgramPopup: () => void;
  resetPopupDismissal: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function normalizeRoute(pathname: string): { langPrefix: Language | null; cleanPath: string } {
  const pathOnly = pathname.split('?')[0] || '/';
  if (pathOnly === '/bn' || pathOnly.startsWith('/bn/')) {
    const rest = pathOnly.slice(3) || '/';
    return { langPrefix: 'bn', cleanPath: rest };
  }
  if (pathOnly === '/en' || pathOnly.startsWith('/en/')) {
    const rest = pathOnly.slice(3) || '/';
    return { langPrefix: 'en', cleanPath: rest };
  }
  return { langPrefix: null, cleanPath: pathOnly || '/' };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initial = normalizeRoute(window.location.pathname);
  const [lang, setLangState] = useState<Language>(initial.langPrefix || 'en');
  const [path, setPath] = useState<string>(initial.cleanPath);
  const [search, setSearch] = useState<string>(window.location.search || '');
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [qaOpen, setQaOpen] = useState<boolean>(false);
  const [popupManualOpen, setPopupManualOpen] = useState<boolean>(false);
  const [popupPreferredSegment, setPopupPreferredSegment] = useState<'event' | 'program' | null>(null);
  const [popupDismissalResetTick, setPopupDismissalResetTick] = useState<number>(0);

  // Strictly in-memory session state (never localStorage or sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<SessionUser | null>(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) throw new Error('Unable to load institutional data.');
      const data = (await res.json()) as BootstrapData;
      setBootstrap(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to AURA server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  }, [lang]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = normalizeRoute(window.location.pathname);
      if (parsed.langPrefix) {
        setLangState(parsed.langPrefix);
      }
      setPath(parsed.cleanPath);
      setSearch(window.location.search || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (to: string) => {
      const [rawPathAndQuery, hashPart] = to.split('#');
      const [rawPathPart, queryPart] = rawPathAndQuery.split('?');
      const targetClean = rawPathPart.startsWith('/') ? rawPathPart : `/${rawPathPart}`;
      const querySuffix = queryPart ? `?${queryPart}` : '';
      const urlWithLang = lang === 'bn' ? `/bn${targetClean === '/' ? '' : targetClean}` : targetClean;
      const fullUrl = `${urlWithLang}${querySuffix}${hashPart ? `#${hashPart}` : ''}`;
      window.history.pushState({}, '', fullUrl);
      setPath(targetClean);
      setSearch(querySuffix);
      if (hashPart) {
        window.requestAnimationFrame(() => {
          setTimeout(() => {
            const el = document.getElementById(hashPart);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 120);
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [lang],
  );

  const setLang = useCallback(
    (nextLang: Language) => {
      setLangState(nextLang);
      const urlWithLang = nextLang === 'bn' ? `/bn${path === '/' ? '' : path}` : path;
      window.history.replaceState({}, '', `${urlWithLang}${search}${window.location.hash || ''}`);
    },
    [path, search],
  );

  const setSession = useCallback((token: string | null, user: SessionUser | null) => {
    setAuthToken(token);
    setAdminUser(user);
  }, []);

  const logout = useCallback(async () => {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setAuthToken(null);
    setAdminUser(null);
  }, [authToken]);

  const openProgramPopup = useCallback((preferredSegment?: 'event' | 'program') => {
    setPopupPreferredSegment(preferredSegment ?? null);
    setPopupManualOpen(true);
  }, []);

  const closeManualProgramPopup = useCallback(() => {
    setPopupManualOpen(false);
    setPopupPreferredSegment(null);
  }, []);

  const resetPopupDismissal = useCallback(() => {
    setPopupDismissalResetTick((n) => n + 1);
  }, []);

  return (
    <AppContext.Provider
      value={{
        path,
        search,
        navigate,
        lang,
        setLang,
        bootstrap,
        loading,
        error,
        refreshBootstrap,
        authToken,
        adminUser,
        setSession,
        logout,
        qaOpen,
        setQaOpen,
        popupManualOpen,
        popupPreferredSegment,
        popupDismissalResetTick,
        openProgramPopup,
        closeManualProgramPopup,
        resetPopupDismissal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
