import React, { useMemo, useState } from 'react';
import { Download, MapPin, QrCode, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeCampaignSummary, formatCurrencyBdt, summarizeProjectsByDistrict } from '../shared/auraLogic';
import { SafeImage } from '../components/SafeImage';
import { ScrollRevealProgress } from '../components/ScrollReveal';

const STATUS_OPTIONS = ['All', 'Fundraising', 'Active', 'Planned', 'Approved', 'Completed', 'On Hold'];

export function ProjectsPage() {
  const { bootstrap, lang, navigate } = useApp();
  const projects = bootstrap?.projects || [];
  const campaigns = bootstrap?.campaigns || [];

  const [statusFilter, setStatusFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedDistrictName, setSelectedDistrictName] = useState<string | null>(null);

  const districtSummaries = useMemo(() => summarizeProjectsByDistrict(projects), [projects]);
  const selectedDistrictSummary = useMemo(
    () => districtSummaries.find((d) => d.district === selectedDistrictName) || null,
    [districtSummaries, selectedDistrictName],
  );

  const districts = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.district)))],
    [projects],
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (districtFilter !== 'All' && p.district !== districtFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${p.projectId} ${p.titleEn} ${p.titleBn} ${p.programArea} ${p.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, statusFilter, districtFilter, query]);

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
            Public Project Verification System
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'প্রকল্প পোর্টফোলিও ও জেলাভিত্তিক পাসপোর্ট' : 'Projects, Districts & Public Passports'}
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-base text-[#536765] max-w-3xl leading-relaxed">
              Every AURA Foundation project carries a unique institutional Project ID, public verification URL, scannable QR code, milestone-calculated progress, and reconciled financial summary.
            </p>
            <a
              href="/api/public/iati.xml"
              download="aura-projects-iati.xml"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white border border-[#DCE8E2] hover:border-[#007F78] text-[#153B3A] rounded-md shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#007F78]" aria-hidden="true" />
              <span>Export IATI 2.03 XML</span>
            </a>
          </div>

          {/* District Highlights & Interactive Passport Selector */}
          {districtSummaries.length > 0 && (
            <div className="mt-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#153B3A] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#007F78]" />
                  <span>
                    {lang === 'bn'
                      ? 'সক্রিয় প্রকল্প জেলা (পাসপোর্ট তালিকা দেখতে জেলায় ক্লিক করুন)'
                      : 'Highlighted Operational Districts (Click a district to open Project Passports)'}
                  </span>
                </h2>
                {selectedDistrictSummary && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDistrictName(null);
                      setDistrictFilter('All');
                    }}
                    className="text-xs text-[#007F78] hover:underline cursor-pointer"
                  >
                    Clear district passport view
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {districtSummaries.map((dist) => {
                  const isSelected = selectedDistrictName === dist.district;
                  return (
                    <button
                      key={dist.district}
                      type="button"
                      onClick={() => {
                        const next = isSelected ? null : dist.district;
                        setSelectedDistrictName(next);
                        setDistrictFilter(next || 'All');
                      }}
                      aria-pressed={isSelected}
                      className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#007F78] bg-[#007F78] text-white'
                          : 'border-[#DCE8E2] bg-white hover:border-[#007F78] text-[#153B3A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-serif text-lg font-semibold">{dist.district}</span>
                        <span
                          className={`font-mono text-xs px-2 py-0.5 rounded ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-[#F4F9F6] text-[#007F78]'
                          }`}
                        >
                          {dist.projectCount} {dist.projectCount === 1 ? 'Passport' : 'Passports'}
                        </span>
                      </div>
                      <p className={`text-xs mt-1 tabular-nums ${isSelected ? 'text-white/90' : 'text-[#536765]'}`}>
                        {dist.activeCount} active · Budget {formatCurrencyBdt(dist.totalBudgetBdt, lang)}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedDistrictSummary && (
                <div
                  className="bg-white border-2 border-[#007F78] rounded-xl p-5 space-y-4 shadow-sm"
                  aria-label={`${selectedDistrictSummary.district} project passports`}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[#DCE8E2] pb-3">
                    <div>
                      <p className="text-xs font-mono uppercase text-[#007F78]">District Project Passports</p>
                      <h3 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                        {selectedDistrictSummary.district} — {selectedDistrictSummary.projectCount} Verified Passport(s)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDistrictName(null)}
                      aria-label="Close district passports panel"
                      className="p-1.5 rounded border border-[#DCE8E2] text-[#536765] hover:text-[#153B3A] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedDistrictSummary.projects.map((dp) => (
                      <div key={dp.projectId} className="p-4 rounded-lg bg-[#F4F9F6] border border-[#DCE8E2] flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-mono text-[#007F78]">
                            <span>{dp.projectId}</span>
                            <span className="text-[#153B3A] font-semibold">{dp.status}</span>
                          </div>
                          <h4 className="font-serif text-lg font-semibold text-[#153B3A]">
                            {lang === 'bn' ? dp.titleBn : dp.titleEn}
                          </h4>
                          <p className="text-xs text-[#536765]">
                            {dp.location} · Manager: {dp.projectManager}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${dp.projectId}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-[#DCE8E2] hover:border-[#007F78] text-[#153B3A] rounded cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Open Full Passport</span>
                          </button>
                          {dp.acceptsDonations && (
                            <button
                              type="button"
                              onClick={() => navigate(`/donate?project=${dp.projectId}`)}
                              className="px-3 py-1.5 text-xs font-semibold bg-[#007F78] hover:bg-[#006660] text-white rounded cursor-pointer"
                            >
                              Support
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Filter Bar */}
          <div className="mt-8 bg-white border border-[#DCE8E2] rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 relative">
              <label htmlFor="project-search" className="sr-only">
                Search projects by ID, title, or location
              </label>
              <Search className="w-4 h-4 text-[#536765] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="project-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by Project ID (e.g. AURA-EDU-2027-001) or keyword..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#DCE8E2] rounded-md text-[#153B3A]"
              />
            </div>

            <div className="md:col-span-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by project status">
              {STATUS_OPTIONS.slice(0, 5).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#007F78] text-white'
                      : 'bg-[#F4F9F6] text-[#536765] hover:text-[#153B3A]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="md:col-span-3">
              <label htmlFor="district-select" className="sr-only">
                Filter by District
              </label>
              <select
                id="district-select"
                value={districtFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setDistrictFilter(val);
                  setSelectedDistrictName(val === 'All' ? null : val);
                }}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md text-[#153B3A] bg-white"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d === 'All' ? 'All Project Locations' : d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Project Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        {filtered.length === 0 ? (
          <div className="p-10 text-center border border-[#DCE8E2] rounded-lg bg-[#F4F9F6] space-y-2">
            <p className="text-base font-medium text-[#153B3A]">No projects match the current filter.</p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setDistrictFilter('All');
                setQuery('');
              }}
              className="text-sm font-semibold text-[#007F78] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filtered.map((p) => {
              const progress = p.verifiedProgressPercent;
              return (
                <article
                  key={p.projectId}
                  className="border border-[#DCE8E2] rounded-lg overflow-hidden bg-white flex flex-col"
                >
                  <div className="aspect-[16/9] bg-[#F4F9F6] overflow-hidden">
                    <SafeImage
                      src={p.imageUrl}
                      alt={lang === 'bn' ? p.titleBn : p.titleEn}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-2.5">
                      <div className="text-xs text-[#536765] flex flex-wrap gap-2">
                        <span className="font-mono font-semibold text-[#007F78]">{p.projectId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.programArea}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#153B3A]">{p.status}</span>
                      </div>
                      <h2 className="font-serif text-2xl text-[#153B3A]">
                        {lang === 'bn' ? p.titleBn : p.titleEn}
                      </h2>
                      <p className="text-xs text-[#536765]">
                        Location: {p.location} · Timeline: {p.startDate} to {p.endDate}
                      </p>
                      <p className="text-sm text-[#536765] leading-relaxed">
                        {lang === 'bn' ? p.shortDescriptionBn : p.shortDescriptionEn}
                      </p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-[#DCE8E2]">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#536765]">Verified Activity Progress</span>
                          <span className="font-mono font-semibold text-[#153B3A] tabular-nums">
                            {progress !== null ? `${progress}%` : 'Baseline pending'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#F4F9F6] rounded-full overflow-hidden border border-[#DCE8E2]">
                          <div className="h-full bg-[#42B86B]" style={{ width: `${progress ?? 0}%` }} />
                        </div>
                        <div className="flex justify-between text-xs text-[#536765] tabular-nums pt-1">
                          <span>Received: {formatCurrencyBdt(p.fundingReceivedBdt, lang)}</span>
                          <span>Approved Budget: {formatCurrencyBdt(p.approvedBudgetBdt, lang)}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/projects/${p.projectId}`)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] hover:text-[#007F78] rounded-md cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Verify &amp; Track Project</span>
                        </button>
                        {p.acceptsDonations && (
                          <button
                            type="button"
                            onClick={() => navigate(`/donate?project=${p.projectId}`)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
                          >
                            Support This Project
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Campaigns Section */}
      {campaigns.length > 0 && (
        <section id="campaigns" className="bg-[#F4F9F6] border-t border-[#DCE8E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
            <h2 className="font-serif text-3xl text-[#153B3A]">Verified Fundraising Campaigns</h2>
            <div className="grid grid-cols-1 gap-6">
              {campaigns.map((camp) => {
                const s = computeCampaignSummary(camp);
                return (
                  <div
                    key={camp.id}
                    className="bg-white border border-[#DCE8E2] rounded-lg p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
                  >
                    <div className="lg:col-span-7 space-y-2">
                      <div className="text-xs font-mono text-[#007F78]">
                        Linked Project: {camp.projectId} · Deadline: {camp.deadline}
                      </div>
                      <h3 className="font-serif text-2xl text-[#153B3A]">
                        {lang === 'bn' ? camp.titleBn : camp.titleEn}
                      </h3>
                      <p className="text-sm text-[#536765]">
                        {lang === 'bn' ? camp.objectiveBn : camp.objectiveEn}
                      </p>
                    </div>
                    <div className="lg:col-span-5 space-y-3">
                      <div className="flex justify-between text-xs tabular-nums">
                        <span className="text-[#536765]">
                          Received: <strong className="text-[#007F78]">{formatCurrencyBdt(s.received, lang)}</strong>
                        </span>
                        <span className="text-[#536765]">
                          Target: {formatCurrencyBdt(s.target, lang)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#F4F9F6] rounded-full overflow-hidden border border-[#DCE8E2]">
                        <div className="h-full bg-[#42B86B]" style={{ width: `${s.progressPercent}%` }} />
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-[#536765] tabular-nums">
                          Remaining Need: {formatCurrencyBdt(s.remainingNeed, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`/donate?project=${camp.projectId}`)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
                        >
                          Donate to Campaign
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
