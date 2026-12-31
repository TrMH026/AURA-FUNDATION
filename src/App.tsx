import React, { lazy, Suspense, useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Footer } from './components/Footer';
import { Header, InstitutionalUtilityStrip } from './components/Header';
import { PartnerLogoStrip } from './components/PartnerLogoStrip';
import { PrivacyBanner } from './components/PrivacyBanner';
import { ProgramPopupModal } from './components/ProgramPopupModal';
import { QaAssistantDrawer } from './components/QaAssistantDrawer';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { OurWorkPage } from './pages/OurWorkPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ImpactReportsPage } from './pages/ImpactReportsPage';
import { TransparencyPage } from './pages/TransparencyPage';
import { DonatePage } from './pages/DonatePage';
import { GetInvolvedPage } from './pages/GetInvolvedPage';
import { NewsStoriesPage } from './pages/NewsStoriesPage';
import { ZakatPage } from './pages/ZakatPage';
import { MyGiftPage } from './pages/MyGiftPage';
import { FundraisersPage } from './pages/FundraisersPage';
import { VerificationPage } from './pages/VerificationPage';
import { GovernancePage } from './pages/GovernancePage';
import { PartnerPortalPage } from './pages/PartnerPortalPage';
import { AnnualReportPage } from './pages/AnnualReportPage';
import { GalleryPage } from './pages/GalleryPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { FieldDiariesPage } from './pages/FieldDiariesPage';
import { RightsHubPage } from './pages/RightsHubPage';
import { CommunityVoicePage } from './pages/CommunityVoicePage';
import { getPrivacyChoices } from './privacyChoices';

// The staff panel is large, so visitors never download it.
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

const SITE_TITLE = document.title;

function NotFound() {
  const { navigate, lang } = useApp();
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="font-serif text-3xl text-[#153B3A]">{lang === 'bn' ? 'পৃষ্ঠাটি পাওয়া যায়নি' : 'Page not found'}</h1>
      <p className="text-sm text-[#536765]">
        {lang === 'bn' ? 'ঠিকানাটি ভুল অথবা পৃষ্ঠাটি সরানো হয়েছে।' : 'The address is wrong or the page was moved.'}
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="px-4 py-2 text-sm font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
      >
        {lang === 'bn' ? 'প্রথম পাতায় যান' : 'Go to the home page'}
      </button>
    </div>
  );
}

function AppRouter() {
  const { path, lang, loading, error, refreshBootstrap } = useApp();
  const [privacy, setPrivacy] = useState<'ask' | 'manage' | null>(() => (getPrivacyChoices() ? null : 'ask'));

  useEffect(() => {
    const heading = document.querySelector('main h1')?.textContent?.trim();
    document.title = path === '/' || !heading ? SITE_TITLE : `${heading} | AURA Foundation`;
  }, [path, lang, loading, error]);

  const renderRoute = () => {
    if (loading) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-3">
          <p className="font-serif text-2xl text-[#153B3A]">AURA Foundation</p>
          <p className="text-sm text-[#536765]">Loading institutional records...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
          <h1 className="font-serif text-2xl text-[#153B3A]">Unable to Load Records</h1>
          <p className="text-sm text-[#536765]">{error}</p>
          <button
            type="button"
            onClick={() => refreshBootstrap()}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      );
    }

    if (path === '/' || path === '') return <HomePage />;
    if (path === '/about') return <AboutPage />;
    if (path === '/our-work') return <OurWorkPage />;
    if (path === '/projects') return <ProjectsPage />;
    if (path.startsWith('/projects/')) {
      const projectId = decodeURIComponent(path.replace('/projects/', '').split('/')[0]);
      return <ProjectDetailPage projectId={projectId} />;
    }
    if (path === '/impact') return <ImpactReportsPage />;
    if (path === '/annual-report') return <AnnualReportPage />;
    if (path === '/transparency') return <TransparencyPage />;
    if (path === '/transparency/report-concern') {
      return <TransparencyPage focusSafeguarding />;
    }
    if (path === '/verify') return <VerificationPage />;
    if (path === '/governance') return <GovernancePage />;
    if (path === '/partners') return <PartnerPortalPage />;
    if (path === '/gallery') return <GalleryPage />;
    if (path === '/privacy') return <PrivacyPolicyPage />;
    if (path === '/donate') return <DonatePage />;
    if (path === '/zakat') return <ZakatPage />;
    if (path === '/my-gift') return <MyGiftPage />;
    if (path === '/fundraisers') return <FundraisersPage />;
    if (path.startsWith('/fundraisers/')) {
      const slug = decodeURIComponent(path.replace('/fundraisers/', '').split('/')[0]);
      return <FundraisersPage slug={slug} />;
    }
    if (path === '/field-diaries') return <FieldDiariesPage />;
    if (path === '/rights') return <RightsHubPage />;
    if (path === '/community-voice') return <CommunityVoicePage />;
    if (path === '/get-involved') return <GetInvolvedPage defaultChannel="volunteer" />;
    if (path === '/contact') return <GetInvolvedPage defaultChannel="contact" />;
    if (path === '/news') return <NewsStoriesPage />;
    if (path.startsWith('/news/')) {
      const slug = decodeURIComponent(path.replace('/news/', '').split('/')[0]);
      return <NewsStoriesPage slug={slug} />;
    }
    if (path === '/admin') return <AdminPage />;

    return <NotFound />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#153B3A]">
      <Header />
      <main id="main-content" className="flex-1">
        <InstitutionalUtilityStrip />
        <Suspense fallback={<p role="status" className="py-24 text-center text-sm text-[#536765]">Loading...</p>}>
          {renderRoute()}
        </Suspense>
      </main>
      {path !== '/admin' && <PartnerLogoStrip />}
      <Footer onPrivacyChoices={() => setPrivacy('manage')} />
      {!loading && !error && <ProgramPopupModal />}
      <QaAssistantDrawer />
      {privacy && <PrivacyBanner key={privacy} managing={privacy === 'manage'} onDone={() => setPrivacy(null)} />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
