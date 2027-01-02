import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Handshake,
  HeartHandshake,
  Landmark,
  Pause,
  Play,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSafeUrl } from '../shared/auraLogic';
import { DEVELOPMENT_STEPS, UI_COPY } from '../i18n/translations';
import { computeCampaignSummary, formatCurrencyBdt } from '../shared/auraLogic';
import { SafeImage } from '../components/SafeImage';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';
import { ScrollRevealNumber, ScrollRevealProgress } from '../components/ScrollReveal';
import { EditorialPhotoFigure } from '../components/EditorialPhotoFigure';
import { NewsletterSignupBox } from '../components/NewsletterSignupBox';
import { SocialConnectBar } from '../components/SocialConnectBar';

export function HomePage() {
  const { bootstrap, lang, navigate } = useApp();
  const copy = UI_COPY[lang];
  const slides = bootstrap?.slides || [];
  const projects = bootstrap?.projects || [];
  const updates = bootstrap?.updates || [];
  const campaigns = bootstrap?.campaigns || [];
  const documents = bootstrap?.documents || [];
  const partners = bootstrap?.partners || [];
  const fieldDiaries = bootstrap?.fieldDiaries || [];
  const summary = bootstrap?.verifiedSummary;
  const legal = bootstrap?.legal;

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  const currentSlide = slides[activeSlide] || slides[0];
  const priorityCampaign = campaigns.find((c) => c.isPriority) || campaigns[0];
  const campaignMetrics = priorityCampaign ? computeCampaignSummary(priorityCampaign) : null;
  const featuredProjects = projects.filter((p) => p.featured).slice(0, 4);

  const impactMetrics = [
    {
      labelEn: 'People Reached (Verified)',
      labelBn: 'যাচাইকৃত উপকারভোগী',
      value: copy.honesty.reportingInProgress,
      period: 'FY 2026–2027',
      source: 'Field Attendance & Service Registers (Anonymized)',
      status: 'Reporting in progress',
      officer: 'Program Monitoring Focal',
      updated: summary?.lastUpdated || '2026-11-27',
    },
    {
      labelEn: 'Active & Fundraising Projects',
      labelBn: 'চলমান ও তহবিল প্রকল্প',
      value: String(summary?.activeOrFundraisingProjects ?? 0),
      numericValue: summary?.activeOrFundraisingProjects ?? 0,
      period: 'Current Portfolio',
      source: 'AURA Public Project Registry',
      status: 'Verified',
      officer: 'Program Management Desk',
      updated: summary?.lastUpdated || '2026-11-27',
    },
    {
      labelEn: 'Planned Community Frameworks',
      labelBn: 'পরিকল্পিত কমিউনিটি প্রকল্প',
      value: String(summary?.plannedProjects ?? 0),
      numericValue: summary?.plannedProjects ?? 0,
      period: 'FY 2026–2027',
      source: 'AURA Public Project Registry',
      status: 'Verified',
      officer: 'Program Management Desk',
      updated: summary?.lastUpdated || '2026-11-27',
    },
    {
      labelEn: 'Verified Funds Received',
      labelBn: 'যাচাইকৃত প্রাপ্ত তহবিল',
      value: formatCurrencyBdt(summary?.fundsReceivedBdt ?? 0, lang),
      numericValue: summary?.fundsReceivedBdt ?? 0,
      formatType: 'bdt' as const,
      period: 'Live Verified Ledger',
      source: 'Reconciled Donation & Grant Ledger',
      status: 'Verified',
      officer: 'Finance & Accounts Desk',
      updated: summary?.lastUpdated || '2026-11-27',
    },
    {
      labelEn: 'Verified Funds Utilized',
      labelBn: 'যাচাইকৃত ব্যয়িত তহবিল',
      value: formatCurrencyBdt(summary?.fundsUtilizedBdt ?? 0, lang),
      numericValue: summary?.fundsUtilizedBdt ?? 0,
      formatType: 'bdt' as const,
      period: 'Live Verified Ledger',
      source: 'Approved Project Expenditure Records',
      status: 'Verified',
      officer: 'Finance & Accounts Desk',
      updated: summary?.lastUpdated || '2026-11-27',
    },
    {
      labelEn: 'Approved Community Volunteer Hours',
      labelBn: 'অনুমোদিত স্বেচ্ছাসেবী শ্রমঘণ্টা',
      value:
        (summary?.approvedVolunteerHours ?? 0) > 0
          ? `${summary?.approvedVolunteerHours} hrs`
          : copy.honesty.reportingInProgress,
      numericValue: (summary?.approvedVolunteerHours ?? 0) > 0 ? summary?.approvedVolunteerHours : undefined,
      formatType: 'hours' as const,
      period: 'Approved Logs Only',
      source: 'AURA Volunteer Hours Registry',
      status: (summary?.approvedVolunteerHours ?? 0) > 0 ? 'Verified' : 'Reporting in progress',
      officer: 'Community Engagement Desk',
      updated: summary?.lastUpdated || '2026-11-27',
    },
  ];

  return (
    <div>
      {/* SECTION 1: DYNAMIC ACCESSIBLE HERO SLIDER */}
      <section
        aria-roledescription="carousel"
        aria-label="AURA Foundation featured initiatives"
        className="relative bg-[#153B3A] text-white overflow-hidden"
      >
        {currentSlide ? (
          <div className="relative min-h-[520px] lg:min-h-[600px] flex items-end lg:items-center">
            <SafeImage
              src={currentSlide.imageUrl}
              alt={lang === 'bn' ? currentSlide.headingBn : currentSlide.headingEn}
              loading="eager"
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                objectPosition:
                  currentSlide.imagePosition === 'top'
                    ? 'center top'
                    : currentSlide.imagePosition === 'bottom'
                      ? 'center bottom'
                      : 'center center',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(95deg, rgba(16, 44, 43, ${Math.min(0.92, currentSlide.overlayIntensity + 0.25)}) 0%, rgba(16, 44, 43, ${currentSlide.overlayIntensity}) 55%, rgba(16, 44, 43, 0.28) 100%)`,
              }}
              aria-hidden="true"
            />

            <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
              <div
                className={`max-w-2xl space-y-6 ${
                  currentSlide.textAlignment === 'center' ? 'mx-auto text-center' : ''
                }`}
              >
                <p className="text-xs font-mono tracking-wider text-[#A7D957] uppercase">
                  {currentSlide.theme} · {copy.secondaryTagline}
                </p>
                <h1 className="editorial-headline text-3xl sm:text-5xl lg:text-[52px] font-bold leading-[1.12] tracking-tight text-white">
                  {lang === 'bn' ? currentSlide.headingBn : currentSlide.headingEn}
                </h1>
                <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl">
                  {lang === 'bn' ? currentSlide.descriptionBn : currentSlide.descriptionEn}
                </p>
                {(currentSlide.isIllustration || currentSlide.photoPlace) && (
                  <p className="text-[11px] font-mono text-white/80">
                    {currentSlide.isIllustration
                      ? lang === 'bn'
                        ? 'চিত্রণ · প্রতিনিধিত্বমূলক দৃশ্যকল্প'
                        : 'Illustration · Representative programme scene'
                      : [currentSlide.photoPlace, currentSlide.photoDate].filter(Boolean).join(' · ')}
                  </p>
                )}

                <div
                  className={`flex flex-wrap items-center gap-4 pt-2 ${
                    currentSlide.textAlignment === 'center' ? 'justify-center' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => navigate(currentSlide.primaryCtaHref)}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#153B3A] bg-[#A7D957] hover:bg-[#b7e26e] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {lang === 'bn'
                        ? currentSlide.primaryCtaLabelBn
                        : currentSlide.primaryCtaLabelEn}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(currentSlide.secondaryCtaHref)}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white border border-white/60 hover:bg-white/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'bn'
                      ? currentSlide.secondaryCtaLabelBn
                      : currentSlide.secondaryCtaLabelEn}
                  </button>
                </div>
              </div>

              {/* Accessible Carousel Controls */}
              {slides.length > 1 && (
                <div className="mt-10 pt-6 border-t border-white/20 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3" role="tablist" aria-label="Hero slides">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === activeSlide}
                        aria-label={`Slide ${idx + 1}: ${s.headingEn}`}
                        onClick={() => setActiveSlide(idx)}
                        className={`h-2 rounded-sm transition-all cursor-pointer ${
                          idx === activeSlide
                            ? 'w-10 bg-[#A7D957]'
                            : 'w-5 bg-white/40 hover:bg-white/70'
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-xs font-mono text-white/80 tabular-nums">
                      0{activeSlide + 1} / 0{slides.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      aria-label={paused ? 'Resume slide rotation' : 'Pause slide rotation'}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-white/90 border border-white/30 rounded-md hover:bg-white/10 cursor-pointer"
                    >
                      {paused ? (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                      }
                      aria-label="Previous slide"
                      className="w-9 h-9 inline-flex items-center justify-center border border-white/30 rounded-md hover:bg-white/10 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                      aria-label="Next slide"
                      className="w-9 h-9 inline-flex items-center justify-center border border-white/30 rounded-md hover:bg-white/10 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <h1 className="font-serif text-4xl font-medium">{copy.primaryTagline}</h1>
          </div>
        )}
      </section>

      {/* SECTION 2: INSTITUTIONAL MISSION STATEMENT */}
      <section className="bg-white border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-2">
              <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                {copy.missionHeading}
              </p>
              <p className="text-sm text-[#536765]">{copy.brandOfficial}</p>
              <p className="text-xs font-mono text-[#536765] pt-2">
                {lang === 'bn' ? 'কর্ম · স্বচ্ছতা · অগ্রগতি' : 'Action · Transparency · Advancement'}
              </p>
            </div>
            <div className="lg:col-span-8 space-y-5">
              <blockquote className="font-serif text-2xl sm:text-3xl lg:text-[34px] text-[#153B3A] leading-[1.3]">
                “{copy.missionText}”
              </blockquote>
              <p className="text-sm text-[#536765] leading-relaxed max-w-2xl">
                {legal?.homepageNotice}
              </p>
              <div className="flex flex-wrap gap-6 pt-2 text-sm font-medium">
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="inline-flex items-center gap-1.5 text-[#007F78] hover:underline cursor-pointer"
                >
                  <span>{lang === 'bn' ? 'আমাদের উদ্দেশ্য ও পরিচালনা কাঠামো' : 'Our Story & 12 Registered Objectives'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/transparency#verify')}
                  className="inline-flex items-center gap-1.5 text-[#153B3A] hover:text-[#007F78] hover:underline cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#42B86B]" aria-hidden="true" />
                  <span>{copy.buttons.verifyAura}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: IMPACT AT A GLANCE (STRICTLY VERIFIED OR HONESTLY MARKED) */}
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                {lang === 'bn' ? 'স্বচ্ছ ও যাচাইকৃত প্রতিবেদন' : 'Clear, Verified Reporting'}
              </p>
              <h2 className="font-serif text-3xl text-[#153B3A]">{copy.sections.impactGlance}</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/impact')}
              className="text-sm font-medium text-[#007F78] hover:underline inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
            >
              <span>{lang === 'bn' ? 'সম্পূর্ণ প্রভাব ড্যাশবোর্ড দেখুন' : 'View Public Impact & M&E Dashboard'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {impactMetrics.map((m) => (
              <div
                key={m.labelEn}
                className="bg-white border border-[#DCE8E2] rounded-lg p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[#536765]">
                    {lang === 'bn' ? m.labelBn : m.labelEn}
                  </p>
                  <p
                    className={`editorial-headline tabular-nums ${
                      m.value === copy.honesty.reportingInProgress
                        ? 'text-xl text-[#536765] italic'
                        : 'text-3xl font-bold text-[#153B3A]'
                    }`}
                  >
                    {typeof m.numericValue === 'number' && m.value !== copy.honesty.reportingInProgress ? (
                      <ScrollRevealNumber
                        value={m.numericValue}
                        formatter={(n) =>
                          m.formatType === 'bdt'
                            ? formatCurrencyBdt(n, lang)
                            : m.formatType === 'hours'
                              ? `${n} hrs`
                              : String(n)
                        }
                      />
                    ) : (
                      m.value
                    )}
                  </p>
                </div>

                <dl className="pt-4 border-t border-[#DCE8E2] text-xs text-[#536765] space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt>Status</dt>
                    <dd className="font-medium text-[#153B3A]">{m.status}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Period</dt>
                    <dd>{m.period}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Source</dt>
                    <dd className="text-right">{m.source}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Officer · Updated</dt>
                    <dd className="text-right tabular-nums">
                      {m.officer} · {m.updated}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: FEATURED PROJECTS */}
      <section className="bg-white border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                {lang === 'bn' ? 'পাবলিক প্রজেক্ট রেজিস্ট্রি' : 'Public Project Registry'}
              </p>
              <h2 className="font-serif text-3xl text-[#153B3A]">
                {copy.sections.featuredProjects}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="text-sm font-medium text-[#007F78] hover:underline inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
            >
              <span>{copy.buttons.allProjects}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featuredProjects.map((project) => {
              const progress = project.verifiedProgressPercent;
              return (
                <article
                  key={project.projectId}
                  className="bg-white border border-[#DCE8E2] rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/9] bg-[#F4F9F6] overflow-hidden">
                    <SafeImage
                      src={project.imageUrl}
                      alt={lang === 'bn' ? project.titleBn : project.titleEn}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#536765]">
                        <span className="font-mono font-medium text-[#007F78]">
                          {project.projectId}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{project.programArea}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#153B3A]">{project.status}</span>
                      </div>

                      <h3 className="font-serif text-xl font-medium text-[#153B3A] leading-snug">
                        {lang === 'bn' ? project.titleBn : project.titleEn}
                      </h3>

                      <p className="text-xs text-[#536765]">
                        {project.location} · Updated {project.lastUpdated}
                      </p>

                      <p className="text-sm text-[#536765] leading-relaxed">
                        {lang === 'bn' ? project.shortDescriptionBn : project.shortDescriptionEn}
                      </p>
                    </div>

                    <div className="space-y-4 pt-2 border-t border-[#DCE8E2]">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#536765]">
                            Verified Milestone Progress
                          </span>
                          <span className="font-mono font-medium text-[#153B3A] tabular-nums">
                            {progress !== null ? `${progress}%` : 'Pending baseline'}
                          </span>
                        </div>
                        <ScrollRevealProgress
                          percent={progress ?? 0}
                          barClassName="bg-[#42B86B]"
                          trackClassName="bg-[#F4F9F6] border border-[#DCE8E2]"
                          ariaLabel={`${project.titleEn} progress`}
                        />
                        <div className="flex items-center justify-between text-xs text-[#536765] tabular-nums pt-1">
                          <span>
                            Received: <strong className="text-[#153B3A]">{formatCurrencyBdt(project.fundingReceivedBdt, lang)}</strong>
                          </span>
                          <span>
                            Budget: {formatCurrencyBdt(project.approvedBudgetBdt, lang)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/projects/${project.projectId}`)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] hover:text-[#007F78] rounded-md transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{copy.buttons.viewProject}</span>
                        </button>
                        {project.acceptsDonations && (
                          <button
                            type="button"
                            onClick={() => navigate(`/donate?project=${project.projectId}`)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md transition-colors cursor-pointer"
                          >
                            <span>{copy.buttons.supportProject}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: LATEST FIELD ACTIVITIES */}
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                {lang === 'bn' ? 'মাঠপর্যায়ের অগ্রগতি' : 'Verified Project Log'}
              </p>
              <h2 className="font-serif text-3xl text-[#153B3A]">
                {copy.sections.latestActivities}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/news')}
              className="text-sm font-medium text-[#007F78] hover:underline inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
            >
              <span>{lang === 'bn' ? 'সব সংবাদ ও গল্প দেখুন' : 'All News & Field Stories'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {updates.slice(0, 6).map((act) => (
              <article
                key={act.id}
                className="bg-white border border-[#DCE8E2] rounded-lg overflow-hidden flex flex-col"
              >
                {act.imageUrl && (
                  <div className="aspect-[16/10] bg-[#F4F9F6] overflow-hidden">
                    <SafeImage
                      src={act.imageUrl}
                      alt={act.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs text-[#536765] flex flex-wrap gap-x-2 gap-y-1">
                      <span className="tabular-nums">{act.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{act.whereHappened}</span>
                    </div>
                    <h3 className="font-serif text-lg font-medium text-[#153B3A] leading-snug">
                      {act.title}
                    </h3>
                    <p className="text-sm text-[#536765] leading-relaxed line-clamp-3">
                      {act.whatHappened}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#DCE8E2] flex items-center justify-between text-xs">
                    <span className="font-mono text-[#007F78]">{act.projectId}</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${act.projectId}`)}
                      className="font-semibold text-[#153B3A] hover:text-[#007F78] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{copy.buttons.readMore}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: PRIORITY CURRENT CAMPAIGN */}
      {priorityCampaign && campaignMetrics && (
        <section className="bg-white border-b border-[#DCE8E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <div className="border border-[#DCE8E2] rounded-lg bg-[#F4F9F6] p-6 sm:p-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="text-xs text-[#536765] flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#007F78] uppercase tracking-wider">
                      {copy.sections.currentCampaign}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{priorityCampaign.projectId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Deadline: {priorityCampaign.deadline}</span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#153B3A]">
                    {lang === 'bn' ? priorityCampaign.titleBn : priorityCampaign.titleEn}
                  </h2>
                  <p className="text-sm sm:text-base text-[#536765] leading-relaxed">
                    {lang === 'bn' ? priorityCampaign.objectiveBn : priorityCampaign.objectiveEn}
                  </p>
                  <p className="text-xs text-[#536765]">
                    All campaign financial figures are computed directly from AURA Foundation’s verified financial ledger. Last ledger update: {priorityCampaign.lastFinancialUpdate}.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/donate?project=${priorityCampaign.projectId}`)}
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md transition-colors cursor-pointer"
                    >
                      {copy.buttons.donateNow}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${priorityCampaign.projectId}`)}
                      className="px-5 py-3 text-sm font-medium text-[#153B3A] bg-white border border-[#DCE8E2] hover:border-[#007F78] rounded-md transition-colors cursor-pointer"
                    >
                      Inspect Project & Financial Record
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#536765]">Verified Progress</span>
                    <span className="font-mono text-sm font-semibold text-[#007F78] tabular-nums">
                      {campaignMetrics.progressPercent}%
                    </span>
                  </div>
                  <ScrollRevealProgress
                    percent={campaignMetrics.progressPercent}
                    barClassName="bg-[#42B86B]"
                    trackClassName="bg-[#F4F9F6] border border-[#DCE8E2]"
                    ariaLabel="Priority campaign funding progress"
                  />

                  <dl className="divide-y divide-[#DCE8E2] text-sm tabular-nums">
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[#536765]">Funding Target</dt>
                      <dd className="font-semibold text-[#153B3A]">
                        {formatCurrencyBdt(campaignMetrics.target, lang)}
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[#536765]">Funds Received</dt>
                      <dd className="font-semibold text-[#007F78]">
                        {formatCurrencyBdt(campaignMetrics.received, lang)}
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[#536765]">Funds Allocated</dt>
                      <dd className="text-[#153B3A]">
                        {formatCurrencyBdt(campaignMetrics.allocated, lang)}
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[#536765]">Funds Utilized</dt>
                      <dd className="text-[#153B3A]">
                        {formatCurrencyBdt(campaignMetrics.utilized, lang)}
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[#536765]">Remaining Funding Need</dt>
                      <dd className="font-semibold text-[#153B3A]">
                        {formatCurrencyBdt(campaignMetrics.remainingNeed, lang)}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 7: OUR DEVELOPMENT APPROACH */}
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl space-y-2 mb-10">
            <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
              {lang === 'bn' ? 'পদ্ধতিগত উন্নয়ন' : 'How AURA Works'}
            </p>
            <h2 className="font-serif text-3xl text-[#153B3A]">{copy.sections.devApproach}</h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              {lang === 'bn'
                ? 'স্থানীয় পরিবারের কথা শোনা থেকে শুরু করে খোলামেলা আর্থিক ও প্রভাব প্রতিবেদন প্রকাশ—প্রতিটি প্রকল্প ছয়টি স্পষ্ট ধাপে পরিচালিত হয়।'
                : 'Every project follows six clear steps—from listening to local families to sharing honest financial and impact reports.'}
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {DEVELOPMENT_STEPS.map((step) => (
              <li
                key={step.num}
                className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-2"
              >
                <div className="font-mono text-xs font-semibold text-[#007F78]">
                  Step {step.num}
                </div>
                <h3 className="font-serif text-lg font-medium text-[#153B3A]">
                  {lang === 'bn' ? step.bn : step.en}
                </h3>
                <p className="text-sm text-[#536765] leading-relaxed">
                  {lang === 'bn' ? step.detailBn : step.detailEn}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* SECTION 8 & 9: VERIFIED PARTNERS + LATEST REPORTS */}
      <section className="bg-white border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Verified Partners */}
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
              {lang === 'bn' ? 'স্বচ্ছ অংশীদারিত্ব নীতি' : 'Partner Integrity'}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#153B3A]">
              {copy.sections.partners}
            </h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              {copy.honesty.partnerPolicyText}
            </p>

            {partners.length === 0 ? (
              <div className="p-5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-lg space-y-3">
                <p className="text-sm font-medium text-[#153B3A]">
                  {copy.honesty.noVerifiedPartnersYet}
                </p>
                <p className="text-xs text-[#536765] leading-relaxed">
                  Institutional donors, government bodies, universities, and CSR teams interested in formal collaboration can review our verification record and submit a partnership inquiry.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/get-involved#partnerships')}
                  className="text-xs font-semibold text-[#007F78] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Explore Partnership & Grant Readiness</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <>
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {partners.slice(0, 6).map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => navigate('/partners')}
                        className="w-full h-full min-h-28 p-3 flex flex-col items-center justify-center gap-2 bg-white border border-[#DCE8E2] hover:border-[#007F78] rounded-lg cursor-pointer"
                      >
                        {p.logoUrl && isSafeUrl(p.logoUrl) && (
                          <img src={p.logoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-14 w-full object-contain" />
                        )}
                        <span className="text-xs font-semibold text-[#153B3A] text-center break-words">{p.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => navigate('/partners')}
                  className="text-xs font-semibold text-[#007F78] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{lang === 'bn' ? 'সকল অংশীদার দেখুন' : 'See all partners'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* Latest Reports */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                  {lang === 'bn' ? 'প্রকাশিত নথিপত্র' : 'Public Document Access'}
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl text-[#153B3A] mt-1">
                  {copy.sections.latestReports}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/impact#library')}
                className="text-xs font-semibold text-[#007F78] hover:underline whitespace-nowrap cursor-pointer"
              >
                {copy.buttons.viewAllReports}
              </button>
            </div>

            <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-lg">
              {documents.slice(0, 4).map((doc) => (
                <div
                  key={doc.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-[#536765]">
                      <span className="font-medium text-[#007F78]">{doc.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{doc.reportingPeriod}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{doc.version}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#153B3A]">{doc.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/impact#library')}
                    className="text-xs font-semibold text-[#007F78] hover:underline shrink-0 cursor-pointer self-start sm:self-center"
                  >
                    Read Summary
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8.5: EDITORIAL FIELD DIARIES & NEWSLETTER DIGEST */}
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
          <NakshiKanthaDivider label={lang === 'bn' ? 'মাঠপর্যায়ের ডায়েরি ও মাসিক প্রতিবেদন' : 'Field Dispatches & Monthly Digest'} />

          {fieldDiaries.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
                    {lang === 'bn' ? 'প্রজেক্ট অফিসারদের নোটবুক' : 'Project Officer Notebook'}
                  </p>
                  <h2 className="editorial-headline text-3xl font-bold text-[#153B3A] mt-1">
                    {lang === 'bn' ? 'প্রকাশিত মাঠপর্যায়ের ডায়েরি' : 'Published Field Diaries'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/field-diaries')}
                  className="text-sm font-medium text-[#007F78] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{lang === 'bn' ? 'সব ডায়েরি পড়ুন' : 'All Field Diaries'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {fieldDiaries.slice(0, 2).map((diary) => (
                  <article key={diary.id} className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#536765] font-mono">
                      <span className="text-[#007F78] font-semibold">{diary.projectId}</span>
                      <span>·</span>
                      <span>{diary.entryDate}</span>
                      <span>·</span>
                      <span>{diary.location}</span>
                    </div>
                    <h3 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                      {lang === 'bn' ? diary.titleBn : diary.titleEn}
                    </h3>
                    {diary.imageUrl && (
                      <EditorialPhotoFigure
                        src={diary.imageUrl}
                        alt={lang === 'bn' ? diary.titleBn : diary.titleEn}
                        lang={lang}
                        photoPlace={diary.photoPlace}
                        photoDate={diary.photoDate}
                        isIllustration={diary.isIllustration}
                        consentRecorded={diary.consentRecorded}
                        aspectClassName="h-44 w-full"
                      />
                    )}
                    <p className="editorial-dropcap text-sm text-[#536765] leading-relaxed">
                      {lang === 'bn' ? diary.bodyBn : diary.bodyEn}
                    </p>
                    <p className="text-xs text-[#536765] border-t border-[#DCE8E2] pt-3">
                      {lang === 'bn' ? 'প্রতিবেদক:' : 'Logged by:'} <strong className="text-[#153B3A]">{diary.officerName}</strong>
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          <NewsletterSignupBox />
        </div>
      </section>

      {/* SECTION 9.5: CONNECT & FOLLOW AURA FOUNDATION */}
      <section className="bg-white border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-2">
            <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
              {lang === 'bn' ? 'প্রাতিষ্ঠানিক যোগাযোগ মাধ্যম' : 'Official Communication Channels'}
            </p>
            <h2 className="editorial-headline text-2xl sm:text-3xl font-bold text-[#153B3A]">
              {lang === 'bn' ? 'অরা ফাউন্ডেশনের সাথে যুক্ত থাকুন' : 'Connect & Follow AURA Foundation'}
            </h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              {lang === 'bn'
                ? 'মাঠপর্যায়ের কার্যক্রম, প্রতিবেদন, জরুরি আপডেট এবং সরাসরি যোগাযোগের জন্য আমাদের অফিসিয়াল ইমেইল, হোয়াটসঅ্যাপ ও সামাজিক যোগাযোগ মাধ্যম ব্যবহার করুন।'
                : 'Reach our coordination desk directly via email or WhatsApp, or follow verified field updates across AURA Foundation’s official social channels.'}
            </p>
          </div>
          <div className="lg:col-span-6 bg-[#F4F9F6] border border-[#DCE8E2] rounded-xl p-5 sm:p-6 space-y-4">
            <SocialConnectBar variant="standard" includeEmail showLabel />
            <div className="pt-3 border-t border-[#DCE8E2] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#536765]">
              <div>
                <div className="font-semibold text-[#153B3A]">
                  {lang === 'bn' ? 'প্রাতিষ্ঠানিক ইমেইল ও ফোন' : 'Verification Desk'}
                </div>
                <div className="font-mono text-[#007F78] mt-0.5 break-all">
                  {legal?.verificationEmail || 'verification@aurafoundation.org.bd'}
                </div>
                {legal?.generalPhone && <div className="mt-0.5">{legal.generalPhone}</div>}
              </div>
              <div>
                <div className="font-semibold text-[#153B3A]">
                  {lang === 'bn' ? 'নিবন্ধিত কার্যালয়' : 'Registered Office'}
                </div>
                <div className="mt-0.5">{legal?.registeredOffice || 'Dhaka, Bangladesh'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10: GET INVOLVED PATHWAYS */}
      <section className="bg-[#153B3A] text-white border-t-4 border-[#42B86B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold tracking-wider text-[#A7D957] uppercase">
                {copy.secondaryTagline}
              </p>
              <h2 className="editorial-headline text-3xl sm:text-4xl font-bold text-white">
                {copy.sections.getInvolved}
              </h2>
              <p className="text-sm sm:text-base text-white/95 leading-relaxed">
                {lang === 'bn'
                  ? 'ব্যক্তিগত দাতা, দক্ষ স্বেচ্ছাসেবক, শিক্ষার্থী গবেষক, কর্পোরেট সিএসআর অথবা প্রাতিষ্ঠানিক দাতা—সবার জন্য স্পষ্ট ও জবাবদিহিমূলক অংশগ্রহণের পথ রয়েছে।'
                  : 'Whether you are an individual supporter, skilled volunteer, student researcher, corporate CSR lead, or institutional donor, there is a clear and accountable pathway to collaborate.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/get-involved')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#153B3A] bg-[#A7D957] hover:bg-[#b8e46b] rounded-md transition-colors cursor-pointer self-start lg:self-auto shrink-0 shadow-sm"
            >
              <span>{lang === 'bn' ? 'সব অংশগ্রহণ পথ দেখুন' : 'Explore All Pathways'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {[
              {
                title: lang === 'bn' ? 'অনুদান দিন' : 'Donate',
                desc:
                  lang === 'bn'
                    ? 'যাচাইকৃত রসিদসহ নির্দিষ্ট প্রকল্প বা সাধারণ তহবিলে সহায়তা করুন।'
                    : 'Support a restricted project or general fund with verified receipts.',
                cta: lang === 'bn' ? 'অনুদান করুন' : 'Donate Now',
                href: '/donate',
                icon: HeartHandshake,
                featured: true,
              },
              {
                title: lang === 'bn' ? 'স্বেচ্ছাসেবক হোন' : 'Volunteer',
                desc:
                  lang === 'bn'
                    ? 'মাঠপর্যায়ের উদ্যোগে যুক্ত হোন অথবা পেশাগত দক্ষতা দিয়ে সহায়তা করুন।'
                    : 'Join community field initiatives or contribute professional skills.',
                cta: lang === 'bn' ? 'নিবন্ধন করুন' : 'Join Volunteer Team',
                href: '/get-involved#forms',
                icon: Users,
                featured: false,
              },
              {
                title: lang === 'bn' ? 'অংশীদার হন' : 'Partner',
                desc:
                  lang === 'bn'
                    ? 'স্থানীয় উন্নয়ন, জলবায়ু বা স্বাস্থ্য কর্মসূচি যৌথভাবে বাস্তবায়ন করুন।'
                    : 'Co-implement local development, climate, or health programs.',
                cta: lang === 'bn' ? 'অংশীদারিত্ব প্রস্তাব' : 'Explore Partnership',
                href: '/get-involved#partnerships',
                icon: Handshake,
                featured: false,
              },
              {
                title: lang === 'bn' ? 'প্রকল্পে সহায়তা করুন' : 'Support a Project',
                desc:
                  lang === 'bn'
                    ? 'প্রকল্প আইডি দিয়ে অগ্রগতি ও কিউআর রেকর্ড সরাসরি যাচাই করুন।'
                    : 'Track progress by Project ID and scan public QR records.',
                cta: lang === 'bn' ? 'প্রকল্প দেখুন' : 'View Projects',
                href: '/projects',
                icon: FolderKanban,
                featured: false,
              },
              {
                title: lang === 'bn' ? 'প্রাতিষ্ঠানিক অনুদান' : 'Institutional Grants',
                desc:
                  lang === 'bn'
                    ? 'আইনি যাচাই, নিবন্ধিত উদ্দেশ্য ও অনুদান প্রস্তুতি পর্যালোচনা করুন।'
                    : 'Review legal verification, MOA objectives, and grant readiness.',
                cta: lang === 'bn' ? 'যাচাই পোর্টাল' : 'Review Readiness',
                href: '/transparency#verify',
                icon: Landmark,
                featured: false,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className={`group text-left p-5 rounded-xl bg-white text-[#153B3A] border shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-5 cursor-pointer ${
                    item.featured
                      ? 'border-[#A7D957] ring-2 ring-[#A7D957]/60'
                      : 'border-[#DCE8E2] hover:border-[#42B86B]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border ${
                          item.featured
                            ? 'bg-[#007F78] text-white border-[#007F78]'
                            : 'bg-[#F4F9F6] text-[#007F78] border-[#DCE8E2] group-hover:bg-[#007F78] group-hover:text-white group-hover:border-[#007F78]'
                        } transition-colors`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      {item.featured && (
                        <span className="text-[11px] font-mono font-semibold uppercase tracking-wide text-[#007F78] bg-[#F4F9F6] border border-[#DCE8E2] px-2 py-0.5 rounded">
                          {lang === 'bn' ? 'প্রাথমিক' : 'Priority'}
                        </span>
                      )}
                    </div>
                    <h3 className="editorial-headline text-xl font-bold text-[#153B3A] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#536765] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <span
                    className={`w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-md text-xs font-semibold transition-colors ${
                      item.featured
                        ? 'bg-[#007F78] text-white group-hover:bg-[#006660]'
                        : 'bg-[#F4F9F6] text-[#007F78] border border-[#DCE8E2] group-hover:bg-[#007F78] group-hover:text-white group-hover:border-[#007F78]'
                    }`}
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
