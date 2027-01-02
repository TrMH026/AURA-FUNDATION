import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Globe, HelpCircle, Menu, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_COPY } from '../i18n/translations';
import { AuraLogo } from './AuraLogo';
import { SocialConnectBar } from './SocialConnectBar';
import { SearchModal } from './SearchModal';

interface NavSubItem {
  labelEn: string;
  labelBn: string;
  href: string;
}

interface NavGroup {
  id: string;
  labelEn: string;
  labelBn: string;
  href: string;
  items: NavSubItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'about',
    labelEn: 'About',
    labelBn: 'আমাদের সম্পর্কে',
    href: '/about',
    items: [
      { labelEn: 'Our Story & Positioning', labelBn: 'আমাদের গল্প ও পরিচয়', href: '/about#story' },
      { labelEn: 'Vision, Mission & Values', labelBn: 'রূপকল্প, লক্ষ্য ও মূল্যবোধ', href: '/about#mission' },
      { labelEn: '12 Registered Objectives (MOA)', labelBn: '১২টি নিবন্ধিত উদ্দেশ্য', href: '/about#objectives' },
      { labelEn: 'Governance & Board Directory', labelBn: 'পরিচালনা পর্ষদ ও নীতিমালা', href: '/governance' },
      { labelEn: 'Legal Verification Portal', labelBn: 'আইনি যাচাই পোর্টাল', href: '/verify' },
      { labelEn: '3-Year Institutional Roadmap', labelBn: '৩-বছরের উন্নয়ন রূপরেখা', href: '/about#roadmap' },
    ],
  },
  {
    id: 'work',
    labelEn: 'Programs & Projects',
    labelBn: 'কর্মসূচি ও প্রকল্প',
    href: '/projects',
    items: [
      { labelEn: 'All 8 Program Pillars (Our Work)', labelBn: '৮টি কর্মসূচি ক্ষেত্র', href: '/our-work' },
      { labelEn: 'Women’s Empowerment Focus', labelBn: 'নারীর ক্ষমতায়ন ও অন্তর্ভুক্তি', href: '/our-work/sustainable-livelihoods' },
      { labelEn: 'Active Projects & District Passports', labelBn: 'চলমান প্রকল্প ও জেলা পাসপোর্ট', href: '/projects' },
      { labelEn: 'Know Your Rights & Legal Aid Hub', labelBn: 'অধিকার ও আইনি সহায়তা কেন্দ্র', href: '/rights' },
      { labelEn: 'Priority Campaigns', labelBn: 'অগ্রাধিকার ক্যাম্পেইন', href: '/projects#campaigns' },
      { labelEn: 'Supporter Fundraisers', labelBn: 'ব্যক্তিগত তহবিল সংগ্রহ', href: '/fundraisers' },
      { labelEn: 'Project Verification & QR Tracker', labelBn: 'প্রকল্প যাচাই ও কিউআর ট্র্যাকার', href: '/projects/AURA-EDU-2027-001' },
    ],
  },
  {
    id: 'impact',
    labelEn: 'Impact & Reports',
    labelBn: 'প্রভাব ও প্রতিবেদন',
    href: '/impact',
    items: [
      { labelEn: 'Public Impact & M&E Dashboard', labelBn: 'পাবলিক প্রভাব ড্যাশবোর্ড', href: '/impact#dashboard' },
      { labelEn: 'Annual Report (Interactive & PDF)', labelBn: 'বার্ষিক প্রতিবেদন ও পিডিএফ', href: '/annual-report' },
      { labelEn: 'Reports & Document Library', labelBn: 'প্রতিবেদন ও নথিপত্র লাইব্রেরি', href: '/impact#library' },
      { labelEn: 'Photo & Video Gallery', labelBn: 'ছবি ও ভিডিও গ্যালারি', href: '/gallery' },
      { labelEn: 'Field Diaries (Officer Logs)', labelBn: 'মাঠপর্যায়ের ডায়েরি', href: '/field-diaries' },
      { labelEn: 'News & Field Stories', labelBn: 'সংবাদ ও গল্প', href: '/news' },
      { labelEn: 'Photo Gallery', labelBn: 'ছবির গ্যালারি', href: '/gallery' },
    ],
  },
  {
    id: 'transparency',
    labelEn: 'Transparency',
    labelBn: 'স্বচ্ছতা',
    href: '/transparency',
    items: [
      { labelEn: 'Financial Accountability Portal', labelBn: 'আর্থিক স্বচ্ছতা পোর্টাল', href: '/transparency#finance' },
      { labelEn: 'Verify Registration, Tax & Audits', labelBn: 'নিবন্ধন, কর ও অডিট যাচাই', href: '/verify' },
      { labelEn: 'Community Voice Delivery Ledger', labelBn: 'কমিউনিটি ভয়েস ও বাস্তবায়ন যাচাই', href: '/community-voice' },
      { labelEn: 'Governance & Policies', labelBn: 'পরিচালনা ও নীতিমালা', href: '/governance' },
      { labelEn: 'Data & Privacy Policy', labelBn: 'গোপনীয়তা ও তথ্য সুরক্ষা নীতি', href: '/privacy' },
      { labelEn: 'Report a Concern (Confidential)', labelBn: 'গোপন অভিযোগ জানান', href: '/transparency/report-concern' },
    ],
  },
  {
    id: 'involved',
    labelEn: 'Get Involved',
    labelBn: 'যুক্ত হোন',
    href: '/get-involved',
    items: [
      { labelEn: 'Become a Monthly Sustainer / Donate', labelBn: 'মাসিক সহায়তাকারী বা দান করুন', href: '/donate' },
      { labelEn: 'Zakat Calculator & Allocation', labelBn: 'যাকাত ক্যালকুলেটর ও খাত', href: '/zakat' },
      { labelEn: 'My Gift & Receipt Portal', labelBn: 'আমার অনুদান ও সনদ পোর্টাল', href: '/my-gift' },
      { labelEn: 'Volunteer & Community Hours Log', labelBn: 'স্বেচ্ছাসেবী ও শ্রমঘণ্টা লগ', href: '/get-involved#hours' },
      { labelEn: 'Institutional Partner Portal', labelBn: 'প্রাতিষ্ঠানিক পার্টনার পোর্টাল', href: '/partners' },
      { labelEn: 'Contact AURA Foundation', labelBn: 'যোগাযোগ করুন', href: '/contact' },
    ],
  },
];

export function Header() {
  const { path, navigate, lang, setLang } = useApp();
  const copy = UI_COPY[lang];
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleNav = (href: string) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    navigate(href);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#DCE8E2] no-print">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-[#007F78] focus:text-white focus:px-4 focus:py-2 focus:rounded-md focus:text-sm"
        >
          Skip to main content
        </a>

        <InstitutionalUtilityStrip onOpenSearch={() => setSearchOpen(true)} />

        {/* Strict 3-Zone Top Bar Contract: Brand — Concise Single-Line Nav — Primary Donate Action */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Mark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="inline-flex items-center shrink-0 focus-visible:outline-[#007F78]"
          aria-label="AURA Foundation Home"
        >
          <AuraLogo variant="horizontal" />
        </a>

        {/* Zone 2: 5 Concise Single-Line Navigation Links with Accessible Submenus */}
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6"
        >
          {NAV_GROUPS.map((group) => {
            const isActive =
              (group.id === 'about' && (path === '/about' || path === '/governance' || path === '/verify')) ||
              (group.id === 'work' && (path.startsWith('/projects') || path.startsWith('/our-work') || path === '/rights' || path.startsWith('/fundraisers'))) ||
              (group.id === 'impact' && (path === '/impact' || path.startsWith('/news') || path === '/annual-report' || path === '/field-diaries' || path === '/gallery')) ||
              (group.id === 'transparency' && (path.startsWith('/transparency') || path === '/verify' || path === '/community-voice' || path === '/governance' || path === '/privacy')) ||
              (group.id === 'involved' && (path === '/get-involved' || path === '/contact' || path === '/zakat' || path === '/my-gift' || path === '/partners'));

            const isOpen = openDropdown === group.id;

            return (
              <div key={group.id} className="relative">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  onClick={() => setOpenDropdown(isOpen ? null : group.id)}
                  className={`inline-flex items-center gap-1 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#007F78] underline underline-offset-8 decoration-2 decoration-[#42B86B]'
                      : 'text-[#153B3A] hover:text-[#007F78]'
                  }`}
                >
                  <span>{lang === 'bn' ? group.labelBn : group.labelEn}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#536765] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-full mt-2 w-72 bg-white border border-[#DCE8E2] rounded-lg shadow-lg py-2 z-50"
                  >
                    {group.items.map((item) => (
                      <a
                        key={item.href}
                        role="menuitem"
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          handleNav(item.href);
                        }}
                        className="block px-4 py-2.5 text-sm text-[#153B3A] hover:bg-[#F4F9F6] hover:text-[#007F78] transition-colors"
                      >
                        {lang === 'bn' ? item.labelBn : item.labelEn}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (+ Mobile Menu Button on small screens) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('/donate')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copy.nav.donate}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-[#DCE8E2] text-[#153B3A] hover:bg-[#F4F9F6] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Accessible Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#DCE8E2] bg-white max-h-[80vh] overflow-y-auto">
          <div className="px-4 py-4 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE8E2]">
              <span className="text-xs font-medium text-[#536765]">
                {lang === 'bn' ? 'ভাষা নির্বাচন করুন' : 'Language'}
              </span>
              <div className="inline-flex items-center gap-1 p-1 bg-[#F4F9F6] rounded-md border border-[#DCE8E2]">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                    lang === 'en' ? 'bg-white text-[#153B3A] shadow-xs' : 'text-[#536765]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                    lang === 'bn' ? 'bg-white text-[#153B3A] shadow-xs' : 'text-[#536765]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>

            {NAV_GROUPS.map((group) => (
              <div key={group.id} className="space-y-2">
                <div className="text-xs font-semibold text-[#007F78] tracking-wide">
                  {lang === 'bn' ? group.labelBn : group.labelEn}
                </div>
                <div className="grid grid-cols-1 gap-1 pl-2 border-l border-[#DCE8E2]">
                  {group.items.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(item.href);
                      }}
                      className="py-2 px-2 text-sm text-[#153B3A] hover:text-[#007F78]"
                    >
                      {lang === 'bn' ? item.labelBn : item.labelEn}
                    </a>
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-3 border-t border-[#DCE8E2] flex flex-wrap items-center justify-between gap-3 text-sm">
              <SocialConnectBar variant="compact" includeEmail />
              <button
                type="button"
                onClick={() => handleNav('/transparency/report-concern')}
                className="text-[#007F78] font-medium py-2 cursor-pointer"
              >
                {copy.nav.reportConcern}
              </button>
            </div>
          </div>
        </div>
      )}
      </header>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

/**
 * Compact operational utility strip pinned at the very top of the sticky header
 * for quick verification, reporting, social links, event announcements, search, QA, and EN/বাংলা switching.
 */
export function InstitutionalUtilityStrip({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const { lang, setLang, navigate, setQaOpen, bootstrap, openProgramPopup } = useApp();
  const copy = UI_COPY[lang];
  const popupActive = Boolean(bootstrap?.popup?.enabled);
  const hasEventSegment = Boolean(
    bootstrap?.popup?.eventEnabled && (bootstrap?.popup?.eventTitleEn || bootstrap?.popup?.eventTitleBn || '').trim(),
  );

  return (
    <div className="bg-[#F4F9F6] border-b border-[#DCE8E2] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-[#536765]">
          <div className="flex items-center gap-x-2 whitespace-nowrap min-w-0">
            <span className="hidden 2xl:inline font-medium text-[#153B3A]">{copy.brandOfficial}</span>
            <span aria-hidden="true" className="hidden 2xl:inline">·</span>
            <span className="hidden xl:inline 2xl:hidden font-medium text-[#153B3A]">AURA Foundation</span>
            <span aria-hidden="true" className="hidden xl:inline 2xl:hidden">·</span>
            <span className="hidden lg:inline">{lang === 'bn' ? 'বাংলাদেশ' : 'Bangladesh'}</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <button
              type="button"
              onClick={() => navigate('/verify')}
              className="text-[#007F78] hover:underline font-medium cursor-pointer whitespace-nowrap"
            >
              {copy.nav.verify}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('/transparency/report-concern')}
              className="hover:text-[#007F78] hover:underline cursor-pointer whitespace-nowrap"
            >
              {copy.nav.reportConcern}
            </button>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between lg:justify-end gap-2 w-full lg:w-auto shrink-0">
            <SocialConnectBar variant="compact" includeEmail className="shrink-0" />
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 sm:gap-2 shrink-0">
              <span aria-hidden="true" className="hidden sm:inline text-[#DCE8E2]">|</span>
              {popupActive && (
                <button
                  type="button"
                  onClick={() => openProgramPopup(hasEventSegment ? 'event' : 'program')}
                  aria-label={
                    hasEventSegment
                      ? lang === 'bn'
                        ? 'নতুন ইভেন্ট ও ঘোষণা পপ-আপ দেখুন'
                        : 'Open new event and program announcement'
                      : lang === 'bn'
                        ? 'চলমান কর্মসূচির ঘোষণা দেখুন'
                        : 'Open program announcement'
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#DCE8E2] bg-white hover:border-[#007F78] text-[#153B3A] font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Bell className="w-3.5 h-3.5 text-[#007F78]" aria-hidden="true" />
                  <span>
                    {hasEventSegment
                      ? lang === 'bn'
                        ? 'ইভেন্ট নোটিশ'
                        : 'New Event'
                      : lang === 'bn'
                        ? 'ঘোষণা'
                        : 'Notice'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenSearch?.()}
                aria-label={lang === 'bn' ? 'ওয়েবসাইট অনুসন্ধান করুন' : 'Search website'}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#DCE8E2] bg-white hover:border-[#007F78] text-[#153B3A] font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-[#007F78]" aria-hidden="true" />
                <span>{lang === 'bn' ? 'খুঁজুন' : 'Search'}</span>
              </button>
              <button
                type="button"
                onClick={() => setQaOpen(true)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#DCE8E2] bg-white hover:border-[#007F78] text-[#007F78] font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'জিজ্ঞাসা করুন' : 'Ask AURA'}</span>
              </button>
              <div className="inline-flex items-center gap-1 shrink-0" role="group" aria-label="Language switcher">
                <Globe className="w-3.5 h-3.5 text-[#007F78]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`px-1 py-0.5 rounded cursor-pointer whitespace-nowrap ${
                    lang === 'en' ? 'font-semibold text-[#153B3A] underline underline-offset-4 decoration-[#42B86B]' : 'text-[#536765] hover:text-[#153B3A]'
                  }`}
                >
                  EN
                </button>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  aria-pressed={lang === 'bn'}
                  className={`px-1 py-0.5 rounded cursor-pointer whitespace-nowrap ${
                    lang === 'bn' ? 'font-semibold text-[#153B3A] underline underline-offset-4 decoration-[#42B86B]' : 'text-[#536765] hover:text-[#153B3A]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
