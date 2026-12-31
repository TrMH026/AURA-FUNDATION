import React, { useMemo, useState } from 'react';
import { ArrowRight, Download, FileText, Printer, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { escapeCsvCell, formatCurrencyBdt, isSafeUrl } from '../shared/auraLogic';
import type { DocumentItem } from '../shared/types';

const DOCUMENT_CATEGORIES = [
  'All',
  'Annual Reports',
  'Activity Reports',
  'Financial Reports',
  'Audit Reports',
  'Project Proposals',
  'Research Papers',
  'Policy Documents',
  'Organizational Profile',
  'Registration Documents',
  'Press Releases',
] as const;

export function ImpactReportsPage() {
  const { bootstrap, lang, navigate } = useApp();
  const indicators = bootstrap?.indicators || [];
  const documents = bootstrap?.documents || [];
  const summary = bootstrap?.verifiedSummary;
  const communityCount = bootstrap?.communityVerifications?.length ?? 0;

  const [programFilter, setProgramFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Output' | 'Outcome'>('All');

  const [docCategory, setDocCategory] = useState<string>('All');
  const [docQuery, setDocQuery] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);

  const programs = useMemo(
    () => ['All', ...Array.from(new Set(indicators.map((i) => i.programArea)))],
    [indicators],
  );
  const districts = useMemo(
    () => ['All', ...Array.from(new Set(indicators.map((i) => i.district)))],
    [indicators],
  );

  const filteredIndicators = useMemo(() => {
    return indicators.filter((i) => {
      if (programFilter !== 'All' && i.programArea !== programFilter) return false;
      if (districtFilter !== 'All' && i.district !== districtFilter) return false;
      if (typeFilter !== 'All' && i.indicatorType !== typeFilter) return false;
      return true;
    });
  }, [indicators, programFilter, districtFilter, typeFilter]);

  const filteredDocs = useMemo(() => {
    return documents.filter((d) => {
      if (docCategory !== 'All' && d.category !== docCategory) return false;
      if (docQuery.trim()) {
        const q = docQuery.toLowerCase();
        if (!`${d.title} ${d.category} ${d.summary} ${d.reportingPeriod}`.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [documents, docCategory, docQuery]);

  const handleExportCsv = () => {
    const headers = [
      'Indicator ID',
      'Type',
      'Program Area',
      'Project ID',
      'District',
      'Reporting Year',
      'Beneficiary Group',
      'Title',
      'Definition',
      'Unit',
      'Baseline',
      'Target',
      'Actual Result',
      'Data Source',
      'Verification Method',
      'Verification Status',
      'Last Updated',
    ];
    const rows = filteredIndicators.map((i) =>
      [
        i.id,
        i.indicatorType,
        i.programArea,
        i.projectId,
        i.district,
        i.reportingYear,
        i.beneficiaryGroup,
        i.title,
        i.definition,
        i.unit,
        i.baseline,
        i.target,
        i.actualResult,
        i.dataSource,
        i.verificationMethod,
        i.verificationStatus,
        i.lastUpdated,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
    const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AURA-Foundation-Impact-Indicators-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
              {lang === 'bn' ? 'স্বচ্ছ প্রতিবেদন ও নথিপত্র' : 'Open Reporting & Public Documents'}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl text-[#153B3A] max-w-3xl">
              {lang === 'bn' ? 'প্রভাব প্রতিবেদন ও নথিপত্র লাইব্রেরি' : 'Impact Reports & Document Library'}
            </h1>
            <p className="text-base text-[#536765] max-w-2xl leading-relaxed">
              {lang === 'bn'
                ? 'আমরা প্রতিটি প্রকল্পে কী কাজ হয়েছে এবং মানুষের জীবনে কী পরিবর্তন এসেছে তা আলাদাভাবে ও যাচাই করে প্রকাশ করি। উপকারভোগীদের ব্যক্তিগত তথ্য কখনো প্রকাশ করা হয় না।'
                : 'We track what each project delivered separately from long-term results, and we publish only verified numbers. Personal beneficiary records are never shared publicly.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="bg-white border border-[#DCE8E2] rounded-lg p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#007F78]">
                  {lang === 'bn' ? 'আর্থিক প্রতিবেদন' : 'Financial Reporting'}
                </p>
                <p className="font-serif text-2xl text-[#153B3A] tabular-nums">
                  {formatCurrencyBdt(summary?.fundsReceivedBdt ?? 0, lang)}
                </p>
                <p className="text-xs text-[#536765]">
                  {lang === 'bn'
                    ? `ব্যয়িত তহবিল: ${formatCurrencyBdt(summary?.fundsUtilizedBdt ?? 0, lang)}`
                    : `Verified spent: ${formatCurrencyBdt(summary?.fundsUtilizedBdt ?? 0, lang)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/transparency#finance')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#007F78] hover:underline cursor-pointer self-start"
              >
                <span>{lang === 'bn' ? 'আর্থিক হিসাব দেখুন' : 'View Financial Breakdown'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-white border border-[#DCE8E2] rounded-lg p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#007F78]">
                  {lang === 'bn' ? 'বার্ষিক ও প্রকল্প প্রতিবেদন' : 'Annual & Project Reports'}
                </p>
                <p className="font-serif text-2xl text-[#153B3A] tabular-nums">
                  {summary?.activeOrFundraisingProjects ?? 0} {lang === 'bn' ? 'টি চলমান প্রকল্প' : 'Active Projects'}
                </p>
                <p className="text-xs text-[#536765]">
                  {lang === 'bn'
                    ? `${summary?.approvedVolunteerHours ?? 0} ঘণ্টা অনুমোদিত স্বেচ্ছাসেবা`
                    : `${summary?.approvedVolunteerHours ?? 0} approved volunteer hours logged`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/annual-report')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#007F78] hover:underline cursor-pointer self-start"
              >
                <span>{lang === 'bn' ? 'বার্ষিক প্রতিবেদন খুলুন' : 'Open Annual Report (Print / CSV)'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-white border border-[#DCE8E2] rounded-lg p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#007F78]">
                  {lang === 'bn' ? 'জনগোষ্ঠী ও নিরাপত্তা প্রতিবেদন' : 'Community & Safety Reporting'}
                </p>
                <p className="font-serif text-2xl text-[#153B3A] tabular-nums">
                  {communityCount} {lang === 'bn' ? 'টি যাচাইকৃত মতামত' : 'Verified Community Checks'}
                </p>
                <p className="text-xs text-[#536765]">
                  {lang === 'bn'
                    ? 'মাঠপর্যায়ের মতামত দিন অথবা গোপনে অভিযোগ জানান।'
                    : 'Confirm project delivery or file a confidential safety concern.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => navigate('/community-voice')}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  {lang === 'bn' ? 'মতামত দিন' : 'Check Delivery'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/transparency/report-concern')}
                  className="text-[#153B3A] hover:text-[#007F78] hover:underline cursor-pointer"
                >
                  {lang === 'bn' ? 'অভিযোগ জানান' : 'Report a Concern'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PUBLIC IMPACT & M&E DASHBOARD */}
      <section id="dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8 border-b border-[#DCE8E2]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="font-serif text-3xl text-[#153B3A]">
              {lang === 'bn' ? 'প্রকল্প ভিত্তিক ফলাফল ও সূচক' : 'Project Results & Indicators'}
            </h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              {lang === 'bn'
                ? 'আউটপুট বলতে সরাসরি কী বিতরণ বা আয়োজন হয়েছে তা বোঝায়, আর আউটকাম বলতে মানুষের জীবনে আসা পরিবর্তন। এখান থেকে সিএসভি ফাইল ডাউনলোড করতে পারেন।'
                : 'Outputs show what was delivered (such as workbooks or sessions), while Outcomes track lasting benefits. Filter the table below or download it as a CSV file.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer self-start md:self-auto"
          >
            <Download className="w-4 h-4 text-[#007F78]" aria-hidden="true" />
            <span>Export Filtered CSV</span>
          </button>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#F4F9F6] border border-[#DCE8E2] rounded-lg p-4">
          <div>
            <label htmlFor="ind-program" className="block text-xs font-medium text-[#536765] mb-1">
              Program Area
            </label>
            <select
              id="ind-program"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md text-[#153B3A]"
            >
              {programs.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ind-district" className="block text-xs font-medium text-[#536765] mb-1">
              District
            </label>
            <select
              id="ind-district"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md text-[#153B3A]"
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#536765] mb-1">
              Indicator Classification
            </span>
            <div className="flex gap-1.5" role="group" aria-label="Indicator type filter">
              {(['All', 'Output', 'Outcome'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    typeFilter === t
                      ? 'bg-[#007F78] text-white'
                      : 'bg-white border border-[#DCE8E2] text-[#536765] hover:text-[#153B3A]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Indicator Cards / Structured Table */}
        <div className="overflow-x-auto border border-[#DCE8E2] rounded-lg">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2] text-[#153B3A]">
              <tr>
                <th className="p-3.5 font-semibold">Indicator &amp; Definition</th>
                <th className="p-3.5 font-semibold">Type · Project</th>
                <th className="p-3.5 font-semibold">Baseline</th>
                <th className="p-3.5 font-semibold">Target</th>
                <th className="p-3.5 font-semibold">Actual Result</th>
                <th className="p-3.5 font-semibold">Verification Method &amp; Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE8E2] tabular-nums">
              {filteredIndicators.map((ind) => (
                <tr key={ind.id} className="align-top">
                  <td className="p-3.5 max-w-xs space-y-1">
                    <div className="font-semibold text-[#153B3A]">{ind.title}</div>
                    <p className="text-xs text-[#536765] leading-relaxed">{ind.definition}</p>
                    <div className="text-xs text-[#536765]">
                      Group: {ind.beneficiaryGroup} · Unit: {ind.unit}
                    </div>
                  </td>
                  <td className="p-3.5 whitespace-nowrap space-y-1">
                    <div className="font-semibold text-[#007F78]">{ind.indicatorType}</div>
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${ind.projectId}`)}
                      className="font-mono text-xs text-[#153B3A] hover:text-[#007F78] hover:underline cursor-pointer"
                    >
                      {ind.projectId}
                    </button>
                    <div className="text-xs text-[#536765]">
                      {ind.district} · {ind.reportingPeriod}
                    </div>
                  </td>
                  <td className="p-3.5 text-[#536765]">{ind.baseline}</td>
                  <td className="p-3.5 font-medium text-[#153B3A]">{ind.target}</td>
                  <td className="p-3.5">
                    <div className="font-medium text-[#153B3A]">{ind.actualResult}</div>
                    <div className="text-xs text-[#536765]">{ind.verificationStatus}</div>
                  </td>
                  <td className="p-3.5 max-w-xs text-xs text-[#536765] space-y-1">
                    <div>
                      <strong className="text-[#153B3A]">Source:</strong> {ind.dataSource}
                    </div>
                    <div>
                      <strong className="text-[#153B3A]">Method:</strong> {ind.verificationMethod}
                    </div>
                    <div>
                      Updated: {ind.lastUpdated} ({ind.responsibleOfficer})
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SEARCHABLE REPORTS & DOCUMENT LIBRARY */}
      <section id="library" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
            Institutional Repository
          </p>
          <h2 className="font-serif text-3xl text-[#153B3A]">Reports &amp; Document Library</h2>
          <p className="text-sm text-[#536765] max-w-3xl">
            Every published report includes a web-readable summary, version metadata, and printable PDF view. Confidential records, personal NIDs, home addresses, and banking credentials are strictly excluded.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-5 relative">
            <label htmlFor="doc-search" className="sr-only">
              Search documents
            </label>
            <Search className="w-4 h-4 text-[#536765] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="doc-search"
              type="text"
              value={docQuery}
              onChange={(e) => setDocQuery(e.target.value)}
              placeholder="Search annual reports, MOA summary, charters..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#DCE8E2] rounded-md text-[#153B3A]"
            />
          </div>
          <div className="md:col-span-7">
            <label htmlFor="doc-category-select" className="sr-only">
              Filter by document category
            </label>
            <select
              id="doc-category-select"
              value={docCategory}
              onChange={(e) => setDocCategory(e.target.value)}
              className="w-full md:w-72 px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white text-[#153B3A]"
            >
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All 10 Document Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-lg">
            {filteredDocs.length === 0 ? (
              <div className="p-8 text-sm text-[#536765]">
                No public documents published in this category yet.
              </div>
            ) : (
              filteredDocs.map((doc) => (
                <div key={doc.id} className="p-5 space-y-2.5">
                  <div className="text-xs text-[#536765] flex flex-wrap gap-2">
                    <span className="font-semibold text-[#007F78]">{doc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.reportingPeriod}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.version}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.language}</span>
                  </div>
                  <h3 className="font-serif text-xl text-[#153B3A]">{doc.title}</h3>
                  <p className="text-sm text-[#536765] leading-relaxed">{doc.summary}</p>
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="font-mono text-[#536765]">{doc.fileName} ({doc.fileSize})</span>
                    <div className="flex flex-wrap items-center gap-3">
                      {doc.fileUrl && isSafeUrl(doc.fileUrl) && (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#153B3A] hover:text-[#007F78] hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Download PDF</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(doc)}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#007F78] hover:underline cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open Web Brief / Print PDF</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Web-Readable Document Brief Reader */}
          <aside className="lg:col-span-5 border border-[#DCE8E2] rounded-lg p-6 bg-[#F4F9F6] space-y-4">
            {selectedDoc ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#007F78] uppercase">
                      {selectedDoc.category}
                    </div>
                    <h3 className="font-serif text-2xl text-[#153B3A] mt-1">{selectedDoc.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#153B3A] bg-white border border-[#DCE8E2] rounded-md hover:border-[#007F78] cursor-pointer shrink-0 no-print"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Print / PDF</span>
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-xs py-3 border-y border-[#DCE8E2]">
                  <div>
                    <dt className="text-[#536765]">Published</dt>
                    <dd className="font-medium text-[#153B3A] tabular-nums">{selectedDoc.publicationDate}</dd>
                  </div>
                  <div>
                    <dt className="text-[#536765]">Reporting Period</dt>
                    <dd className="font-medium text-[#153B3A]">{selectedDoc.reportingPeriod}</dd>
                  </div>
                  <div>
                    <dt className="text-[#536765]">Version</dt>
                    <dd className="font-medium text-[#153B3A]">{selectedDoc.version}</dd>
                  </div>
                  <div>
                    <dt className="text-[#536765]">Language</dt>
                    <dd className="font-medium text-[#153B3A]">{selectedDoc.language}</dd>
                  </div>
                </dl>
                <p className="text-sm text-[#153B3A] leading-relaxed">{selectedDoc.summary}</p>
                {selectedDoc.fileUrl && isSafeUrl(selectedDoc.fileUrl) && (
                  <div className="pt-1">
                    <a
                      href={selectedDoc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open / Download Official PDF</span>
                    </a>
                  </div>
                )}
                <p className="text-xs text-[#536765] leading-relaxed">
                  Official file reference: <span className="font-mono">{selectedDoc.fileName}</span>. Full signed PDF attachments are managed through AURA’s Document Repository once board approval and redaction checks are completed.
                </p>
              </>
            ) : (
              <div className="space-y-2 py-6">
                <h3 className="font-serif text-xl text-[#153B3A]">Select a Document</h3>
                <p className="text-sm text-[#536765] leading-relaxed">
                  Choose any report or charter from the library to inspect its complete institutional summary, version history, and printable view.
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
