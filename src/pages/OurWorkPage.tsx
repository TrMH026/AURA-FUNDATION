import React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAM_PILLARS } from '../i18n/translations';
import { SafeImage } from '../components/SafeImage';

const PILLAR_FOCUS_ITEMS: Record<string, string[]> = {
  'sustainable-livelihoods': [
    'Women’s community leadership and collective decision-making',
    'Vocational training, entrepreneurship support, and financial literacy',
    'Cooperative market access and women’s economic independence',
    'Gender equality, women’s health awareness, and rights protection',
  ],
  'environment-climate-justice': [
    'Community risk mapping and climate resilience awareness',
    'Coastal and riverine native tree plantation and embankment protection',
    'Salinity adaptation, water safety, and ecological stewardship',
  ],
  'humanitarian-disaster-resilience': [
    'Community vulnerability mapping and early-warning preparedness training',
    'Climate-resilient shelter and emergency coordination readiness',
    'Transparent post-disaster relief verification and community feedback',
  ],
  'education-literacy-knowledge': [
    'Foundational Bangla literacy and numeracy circles for working children',
    'Youth vocational readiness, mentoring, and parent engagement',
    'Learning kits and safe neighborhood study hubs',
  ],
  'healthcare-community-wellbeing': [
    'Maternal and preventive community health awareness camps',
    'Safe drinking water, hygiene, and nutrition referral networks',
    'Confidential clinical referral tracking without public exposure',
  ],
  'human-rights-gender-workers': [
    'Legal literacy clinics on worker protections, wages, and gender rights',
    'Safe referral directory to verified government legal aid helplines',
    'Child protection, disability inclusion, and anti-harassment safeguarding',
  ],
  'youth-digital-innovation': [
    'Digital literacy, cybersecurity hygiene, and safe career mentorship',
    'Youth civic leadership fellowships across rural and urban districts',
    'Practical vocational and research skill-building partnerships',
  ],
  'culture-heritage-arts': [
    'Community cultural dialogues honoring Bangladeshi heritage and unity',
    'Preservation of traditional crafts, inclusive spaces, and social cohesion',
    'Ethical storytelling showcasing community creativity and dignity',
  ],
};

const SLUG_ALIASES: Record<string, string> = {
  'livelihoods-women-inclusion': 'sustainable-livelihoods',
  'disaster-climate-justice': 'humanitarian-disaster-resilience',
  'education-literacy': 'education-literacy-knowledge',
  'environment-green-action': 'environment-climate-justice',
  'rights-governance-aid': 'human-rights-gender-workers',
  'youth-digital-empowerment': 'youth-digital-innovation',
  'healthcare-wellbeing': 'healthcare-community-wellbeing',
  'culture-heritage-community': 'culture-heritage-arts',
};

export function OurWorkPage({ slug }: { slug?: string }) {
  const { lang, bootstrap, navigate } = useApp();
  const projects = bootstrap?.projects || [];

  const normalizedSlug = slug ? SLUG_ALIASES[slug] || slug : undefined;
  const activePillar = normalizedSlug ? PROGRAM_PILLARS.find((p) => p.slug === normalizedSlug) : undefined;

  if (activePillar) {
    const linkedProjects = projects.filter((p) => p.programArea === activePillar.titleEn);
    const focusItems = PILLAR_FOCUS_ITEMS[activePillar.slug] || [
      'Participatory community needs assessment before implementation',
      'Aligned with certified Memorandum of Association objectives',
      'Transparent budgets, milestones, and community feedback tracking',
    ];

    return (
      <div className="bg-white">
        <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-5">
            <button
              type="button"
              onClick={() => navigate('/our-work')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'সব কর্মসূচি দেখুন' : 'Back to All Program Pillars'}</span>
            </button>
            <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
              {activePillar.sdgReadiness}
            </p>
            <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A]">
              {lang === 'bn' ? activePillar.titleBn : activePillar.titleEn}
            </h1>
            <p className="text-base text-[#536765] leading-relaxed max-w-3xl">
              {lang === 'bn' ? activePillar.descriptionBn : activePillar.descriptionEn}
            </p>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 aspect-[16/10] rounded-xl overflow-hidden border border-[#DCE8E2] bg-[#F4F9F6]">
              <SafeImage
                src={activePillar.imageUrl}
                alt={lang === 'bn' ? activePillar.titleBn : activePillar.titleEn}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#153B3A]">
                {lang === 'bn' ? 'কর্মসূচির মূল অগ্রাধিকার' : 'Core Program Priorities'}
              </h2>
              <p className="text-xs text-[#536765] leading-relaxed">
                {lang === 'bn'
                  ? 'প্রস্তাবিত বা পরিকল্পিত কার্যক্রমগুলো কেবল বাস্তবায়ন যাচাইয়ের পরই অর্জিত ফলাফল হিসেবে প্রদর্শিত হয়।'
                  : 'Planned or scoping activities are clearly labeled and never presented as completed achievements.'}
              </p>
              <ul className="space-y-2.5 text-sm text-[#153B3A]">
                {focusItems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#42B86B] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/donate')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
                >
                  Support This Program
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/get-involved#partnerships')}
                  className="px-4 py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer"
                >
                  Propose Partnership
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-[#DCE8E2] pt-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#153B3A]">
              {lang === 'bn' ? 'সংশ্লিষ্ট প্রকল্পসমূহ' : 'Linked Registered Projects'}
            </h2>
            {linkedProjects.length === 0 ? (
              <p className="text-sm text-[#536765]">
                No standalone project registered under this exact pillar label yet; see active initiatives across the portfolio on the Projects page.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {linkedProjects.map((lp) => (
                  <div key={lp.projectId} className="p-5 border border-[#DCE8E2] rounded-lg space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-[#007F78]">
                      <span>{lp.projectId}</span>
                      <span>{lp.status}</span>
                    </div>
                    <h3 className="font-serif text-lg text-[#153B3A]">
                      {lang === 'bn' ? lp.titleBn : lp.titleEn}
                    </h3>
                    <p className="text-xs text-[#536765]">{lp.location}, {lp.district}</p>
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${lp.projectId}`)}
                      className="text-xs font-semibold text-[#007F78] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Project Passport</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
            {lang === 'bn' ? 'আটটি কর্মসূচি ক্ষেত্র' : 'Integrated Development Programs'}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl text-[#153B3A] mt-3 max-w-4xl">
            {lang === 'bn' ? 'আমাদের কাজ ও কর্মসূচিসমূহ' : 'Our Work Across Eight Core Pillars'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            Grounded in AURA Foundation’s certified Memorandum of Association, our programmatic framework integrates humanitarian resilience, education, climate justice, livelihoods, rights, youth innovation, healthcare, and heritage.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {PROGRAM_PILLARS.map((pillar, idx) => {
            const linkedProjects = projects.filter((p) => p.programArea === pillar.titleEn);
            return (
              <article
                key={pillar.slug}
                className="border border-[#DCE8E2] rounded-lg overflow-hidden bg-white flex flex-col"
              >
                <div className="aspect-[16/9] bg-[#F4F9F6] overflow-hidden">
                  <SafeImage
                    src={pillar.imageUrl}
                    alt={lang === 'bn' ? pillar.titleBn : pillar.titleEn}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="text-xs text-[#536765] flex flex-wrap gap-2">
                      <span className="font-mono text-[#007F78]">
                        Pillar {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pillar.sdgReadiness}</span>
                    </div>
                    <h2 className="font-serif text-2xl text-[#153B3A]">
                      {lang === 'bn' ? pillar.titleBn : pillar.titleEn}
                    </h2>
                    <p className="text-sm text-[#536765] leading-relaxed">
                      {lang === 'bn' ? pillar.descriptionBn : pillar.descriptionEn}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#DCE8E2] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-[#536765]">
                      {linkedProjects.length > 0
                        ? `${linkedProjects.length} registered project${linkedProjects.length > 1 ? 's' : ''} in portfolio`
                        : 'Concept & community scoping framework'}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/our-work/${pillar.slug}`)}
                        className="font-semibold text-[#153B3A] hover:text-[#007F78] hover:underline cursor-pointer"
                      >
                        Program Details
                      </button>
                      {linkedProjects.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/projects/${linkedProjects[0].projectId}`)}
                          className="font-semibold text-[#007F78] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Inspect {linkedProjects[0].projectId}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate('/get-involved#partnerships')}
                          className="font-semibold text-[#007F78] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Propose Collaboration</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

