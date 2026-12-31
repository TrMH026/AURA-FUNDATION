import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MOA_OBJECTIVES, UI_COPY } from '../i18n/translations';

const ROADMAP = [
  {
    year: 'Year 1',
    title: 'Digital Credibility',
    objective: 'Establish a credible digital presence and reliable organizational information system.',
    priorities: [
      'Complete bilingual (English & Bangla) institutional website',
      'Verified legal identity & MOA-aligned public profile',
      'Governance, Executive Committee & safeguarding policy adoption',
      'Public Project Management System with QR verification',
      'Secure direct donation platform with server-side reconciliation',
      'Inaugural activity reports, financial charter & regular field updates',
    ],
  },
  {
    year: 'Year 2',
    title: 'Partnership & Funding Readiness',
    objective: 'Make AURA easier to evaluate, verify, and collaborate with for government bodies, donors, and INGOs.',
    priorities: [
      'Project-level audited financial reporting & grant utilization records',
      'Dedicated institutional funding repository & grant tracker',
      'Downloadable project proposals & baseline research publications',
      'Expanded public Monitoring & Evaluation (M&E) outcome reporting',
      'Corporate CSR & university research collaboration frameworks',
    ],
  },
  {
    year: 'Year 3',
    title: 'International Visibility & Data Transparency',
    objective: 'Build the institutional infrastructure required to compete for appropriate international partnerships.',
    priorities: [
      'International partnership portfolio & cross-border collaboration briefs',
      'Open project data standards & IATI publishing readiness',
      'Comprehensive international annual & external audit reporting',
      'Multi-region program evaluation & public knowledge-sharing repository',
      'Global donor accountability communication without overstated claims',
    ],
  },
];

export function AboutPage() {
  const { lang, bootstrap, navigate } = useApp();
  const copy = UI_COPY[lang];
  const legal = bootstrap?.legal;
  const policies = bootstrap?.policies || [];

  return (
    <div className="bg-white">
      {/* Page Header */}
      <section id="story" className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
            {lang === 'bn' ? 'আমাদের সম্পর্কে' : 'About AURA Foundation'}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl text-[#153B3A] mt-3 max-w-4xl leading-tight">
            {copy.brandOfficial}
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[#536765] max-w-2xl leading-relaxed">
            A community-led development foundation in Bangladesh working for unity, human rights, and fair opportunity through honest, measurable action.
          </p>
          <div className="mt-6 text-xs text-[#536765] flex flex-wrap gap-3">
            <span>Last updated: {legal?.lastUpdated || '2026-11-27'}</span>
            <span aria-hidden="true">·</span>
            <span>Based on our founding Memorandum of Association</span>
          </div>
        </div>
      </section>

      {/* Vision, Mission & Values */}
      <section id="mission" className="border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <h2 className="font-serif text-2xl sm:text-3xl text-[#153B3A]">
              Vision, Mission &amp; Core Values
            </h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              We hold ourselves to strict governance standards from day one, while staying completely honest about what is already finished and what is still in progress.
            </p>
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-6 border border-[#DCE8E2] rounded-lg space-y-2">
              <div className="text-xs font-semibold text-[#007F78] uppercase">Primary Tagline</div>
              <p className="font-serif text-xl text-[#153B3A]">{copy.primaryTagline}</p>
            </div>
            <div className="p-6 border border-[#DCE8E2] rounded-lg space-y-2">
              <div className="text-xs font-semibold text-[#007F78] uppercase">Mission Statement</div>
              <p className="text-sm text-[#153B3A] leading-relaxed">{copy.missionText}</p>
            </div>
            <div className="sm:col-span-2 p-6 bg-[#F4F9F6] border border-[#DCE8E2] rounded-lg">
              <div className="text-xs font-semibold text-[#007F78] uppercase mb-3">
                Core Institutional Values
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#153B3A]">
                {[
                  'Unity across communities',
                  'Human rights and human dignity',
                  'Equal opportunity and inclusive development',
                  'Sustainable livelihoods and environmental responsibility',
                  'Community participation and local ownership',
                  'Ethical leadership, transparency, and accountability',
                ].map((val) => (
                  <div key={val} className="flex items-start gap-2">
                    <span className="text-[#42B86B] font-bold" aria-hidden="true">·</span>
                    <span>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 12 Registered MOA Objectives */}
      <section id="objectives" className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl space-y-2 mb-10">
            <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
              Our Founding Charter
            </p>
            <h2 className="font-serif text-3xl text-[#153B3A]">
              12 Core Areas of Work
            </h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              Every project, campaign, and partnership directly supports one or more of the twelve registered goals in our Memorandum of Association.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MOA_OBJECTIVES.map((obj) => (
              <div key={obj.id} className="bg-white border border-[#DCE8E2] rounded-lg p-5 space-y-2">
                <div className="font-mono text-xs text-[#007F78]">
                  Objective {String(obj.id).padStart(2, '0')}
                </div>
                <h3 className="font-serif text-lg text-[#153B3A]">
                  {lang === 'bn' ? obj.bn : obj.en}
                </h3>
                <p className="text-sm text-[#536765] leading-relaxed">
                  {lang === 'bn' ? obj.summaryBn : obj.summaryEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Governance, Executive Committee & Org Structure */}
      <section id="governance" className="border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                Governance &amp; Leadership
              </p>
              <h2 className="font-serif text-3xl text-[#153B3A]">
                Organizational Structure &amp; Executive Oversight
              </h2>
              <p className="text-sm text-[#536765] leading-relaxed">
                {legal?.governanceStructure}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/transparency#verify')}
              className="text-sm font-semibold text-[#007F78] hover:underline inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
            >
              <span>Inspect Legal Verification Page</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(legal?.executiveCommittee || []).map((member, idx) => (
              <div key={idx} className="border border-[#DCE8E2] rounded-lg p-6 space-y-3">
                <div className="text-xs font-semibold text-[#007F78] uppercase">{member.role}</div>
                <h3 className="font-serif text-xl text-[#153B3A]">{member.name}</h3>
                <p className="text-xs text-[#536765]">{member.term}</p>
                <p className="text-sm text-[#536765] leading-relaxed">{member.bio}</p>
              </div>
            ))}
          </div>

          {/* Policies Overview */}
          <div className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-2xl text-[#153B3A]">Institutional Policies Register</h3>
              <button
                type="button"
                onClick={() => navigate('/transparency#safeguarding')}
                className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
              >
                Full Safeguarding &amp; Policies Portal
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {policies.map((pol) => (
                <div
                  key={pol.id}
                  className="p-4 border border-[#DCE8E2] rounded-lg flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-sm font-semibold text-[#153B3A]">{pol.title}</h4>
                    <span className="text-xs font-mono text-[#536765] shrink-0">{pol.version}</span>
                  </div>
                  <p className="text-xs text-[#536765] leading-relaxed">{pol.summary}</p>
                  <div className="text-xs text-[#007F78] font-medium">
                    Status: {pol.approvalStatus}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Three-Year Institutional Growth Roadmap */}
      <section id="roadmap" className="bg-[#F4F9F6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-3xl space-y-2 mb-10">
            <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
              Strategic Institutional Development
            </p>
            <h2 className="font-serif text-3xl text-[#153B3A]">
              Three-Year Institutional Growth Roadmap
            </h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              We do not guarantee global recognition automatically; we build the verifiable governance, financial transparency, and monitoring infrastructure that makes responsible growth possible.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {ROADMAP.map((phase) => (
              <div key={phase.year} className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
                <div className="space-y-1">
                  <div className="font-mono text-xs font-semibold text-[#007F78]">{phase.year}</div>
                  <h3 className="font-serif text-2xl text-[#153B3A]">{phase.title}</h3>
                </div>
                <p className="text-sm text-[#536765] leading-relaxed">{phase.objective}</p>
                <ul className="space-y-2 pt-3 border-t border-[#DCE8E2] text-sm text-[#153B3A]">
                  {phase.priorities.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="text-[#42B86B] font-bold" aria-hidden="true">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
