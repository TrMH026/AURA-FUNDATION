import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAM_PILLARS } from '../i18n/translations';
import { SafeImage } from '../components/SafeImage';

export function OurWorkPage() {
  const { lang, bootstrap, navigate } = useApp();
  const projects = bootstrap?.projects || [];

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
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
