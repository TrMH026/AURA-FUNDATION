import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { FieldDiaryEntry, FinancialBreakdown, ImpactIndicator, Project } from '../shared/types';
import { escapeCsvCell, formatCurrencyBdt } from '../shared/auraLogic';
import { AuraLogo } from '../components/AuraLogo';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

interface AnnualReportResponse {
  report: {
    year: string;
    verifiedDonationCount: number;
    totalDonationsBdt: number;
    totalMatchedBdt: number;
    projectsCount: number;
    projects: Project[];
    indicators: ImpactIndicator[];
    approvedVolunteerHours: number;
    diariesCount: number;
    diaries: FieldDiaryEntry[];
  };
  financial: FinancialBreakdown;
  legalSummary: {
    fullRegisteredName: string;
    shortName: string;
    registrationNumber: string;
    ngoabStatus: string;
    auditStatus: string;
  };
}

export function AnnualReportPage() {
  const { lang } = useApp();
  const [year, setYear] = useState('2027');
  const [data, setData] = useState<AnnualReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/public/annual-report?year=${encodeURIComponent(year)}`)
      .then((r) => r.json())
      .then((json) => {
        if (active) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year]);

  const handleDownloadCsv = () => {
    if (!data) return;
    const headers = ['Project ID', 'Title', 'District', 'Status', 'Approved Budget (BDT)', 'Funds Received (BDT)', 'Expenditure (BDT)'];
    const rows = data.report.projects.map((p) =>
      [p.projectId, p.titleEn, p.district, p.status, p.approvedBudgetBdt, p.fundingReceivedBdt, p.expenditureBdt]
        .map(escapeCsvCell)
        .join(','),
    );
    const summaryRows = [
      '',
      [escapeCsvCell(`Annual Report Summary (${data.report.year})`), escapeCsvCell(`Verified Donations: BDT ${data.report.totalDonationsBdt}`), escapeCsvCell(`Approved Volunteer Hours: ${data.report.approvedVolunteerHours}`)].join(','),
    ];
    const csv = [headers.map(escapeCsvCell).join(','), ...rows, ...summaryRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AURA-Annual-Report-${data.report.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
              {lang === 'bn' ? 'ডেটাবেজ থেকে সরাসরি তৈরি বার্ষিক প্রতিবেদন' : 'Live Annual Accountability Report'}
            </p>
            <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-2">
              {lang === 'bn' ? `বার্ষিক প্রতিবেদন (${year})` : `Annual Report (${year})`}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="annual-report-year" className="text-xs font-semibold text-[#153B3A]">
              {lang === 'bn' ? 'বছর:' : 'Year:'}
            </label>
            <select
              id="annual-report-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="px-3 py-2 text-sm font-mono bg-white border border-[#DCE8E2] rounded-md"
            >
              <option value="2026">2026</option>
              <option value="2027">2027</option>
              <option value="2028">2028</option>
            </select>
            <button
              type="button"
              disabled={!data}
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-white border border-[#DCE8E2] hover:border-[#007F78] text-[#153B3A] rounded-md cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#007F78]" aria-hidden="true" />
              <span>{lang === 'bn' ? 'সিএসভি ডাউনলোড' : 'Download CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#007F78] hover:bg-[#006660] text-white rounded-md cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'প্রিন্ট / পিডিএফ' : 'Print / Export PDF'}</span>
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {loading || !data ? (
          <p className="text-sm text-[#536765]">Generating live Annual Report from database for {year}...</p>
        ) : (
          <>
            <div className="pb-6 border-b-2 border-[#153B3A] flex flex-wrap items-center justify-between gap-4">
              <AuraLogo variant="horizontal" />
              <div className="text-xs font-mono text-[#536765] text-right">
                <p>{data.legalSummary.fullRegisteredName}</p>
                <p>
                  Reg: {data.legalSummary.registrationNumber || 'Pending'} · Audit: {data.legalSummary.auditStatus}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-lg border border-[#DCE8E2] bg-[#F4F9F6]/60 space-y-1.5">
              <h2 className="font-serif text-lg font-bold text-[#153B3A]">
                {lang === 'bn' ? `${data.report.year} সালের সারসংক্ষেপ` : `${data.report.year} Reporting Summary`}
              </h2>
              <p className="text-sm text-[#536765] leading-relaxed max-w-3xl">
                {lang === 'bn'
                  ? `${data.report.year} সালে অরা ফাউন্ডেশন ${data.report.projectsCount}টি প্রকল্পে কাজ করেছে এবং ${data.report.verifiedDonationCount}টি যাচাইকৃত অনুদানে মোট ${formatCurrencyBdt(data.report.totalDonationsBdt, lang)} সংগ্রহ করেছে। স্বেচ্ছাসেবকরা মোট ${data.report.approvedVolunteerHours} ঘণ্টা অনুমোদিত শ্রম দিয়েছেন।`
                  : `In ${data.report.year}, AURA Foundation tracked ${data.report.projectsCount} project(s), recorded ${data.report.verifiedDonationCount} verified donation(s) totaling ${formatCurrencyBdt(data.report.totalDonationsBdt, lang)}, and logged ${data.report.approvedVolunteerHours} approved community volunteer hour(s). All figures come straight from verified records.`}
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-lg border border-[#DCE8E2] bg-[#F4F9F6]">
                <p className="text-xs text-[#536765]">Verified Donations ({data.report.year})</p>
                <p className="editorial-headline text-2xl font-bold text-[#153B3A] mt-1 tabular-nums">
                  {formatCurrencyBdt(data.report.totalDonationsBdt, lang)}
                </p>
                <p className="text-xs font-mono text-[#007F78] mt-1">
                  {data.report.verifiedDonationCount} verified transaction(s)
                </p>
              </div>
              <div className="p-5 rounded-lg border border-[#DCE8E2] bg-[#F4F9F6]">
                <p className="text-xs text-[#536765]">Total Cumulative Funds Received</p>
                <p className="editorial-headline text-2xl font-bold text-[#153B3A] mt-1 tabular-nums">
                  {formatCurrencyBdt(data.financial.fundsReceivedBdt, lang)}
                </p>
                <p className="text-xs font-mono text-[#536765] mt-1">
                  Utilized: {formatCurrencyBdt(data.financial.fundsSpentBdt, lang)}
                </p>
              </div>
              <div className="p-5 rounded-lg border border-[#DCE8E2] bg-[#F4F9F6]">
                <p className="text-xs text-[#536765]">Active Portfolio Projects</p>
                <p className="editorial-headline text-2xl font-bold text-[#153B3A] mt-1 tabular-nums">
                  {data.report.projectsCount}
                </p>
                <p className="text-xs font-mono text-[#536765] mt-1">Verified Project Registry</p>
              </div>
              <div className="p-5 rounded-lg border border-[#DCE8E2] bg-[#F4F9F6]">
                <p className="text-xs text-[#536765]">Approved Volunteer Hours ({data.report.year})</p>
                <p className="editorial-headline text-2xl font-bold text-[#153B3A] mt-1 tabular-nums">
                  {data.report.approvedVolunteerHours} hrs
                </p>
                <p className="text-xs font-mono text-[#007F78] mt-1">Admin-approved logs only</p>
              </div>
            </div>

            <NakshiKanthaDivider label="Program Portfolio Summary" />

            <div className="space-y-3 print-break-inside-avoid">
              <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                Projects Covered in {data.report.year}
              </h2>
              <div className="overflow-x-auto border border-[#DCE8E2] rounded-lg">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
                    <tr>
                      <th className="p-3 font-semibold">Project ID</th>
                      <th className="p-3 font-semibold">Title &amp; District</th>
                      <th className="p-3 font-semibold">Status</th>
                      <th className="p-3 font-semibold">Approved Budget</th>
                      <th className="p-3 font-semibold">Received</th>
                      <th className="p-3 font-semibold">Expenditure</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE8E2] tabular-nums">
                    {data.report.projects.map((p) => (
                      <tr key={p.projectId}>
                        <td className="p-3 font-mono text-[#007F78]">{p.projectId}</td>
                        <td className="p-3">
                          <strong className="text-[#153B3A]">{lang === 'bn' ? p.titleBn : p.titleEn}</strong>
                          <span className="block text-xs text-[#536765]">{p.district}</span>
                        </td>
                        <td className="p-3">{p.status}</td>
                        <td className="p-3">{formatCurrencyBdt(p.approvedBudgetBdt, lang)}</td>
                        <td className="p-3 text-[#007F78] font-medium">{formatCurrencyBdt(p.fundingReceivedBdt, lang)}</td>
                        <td className="p-3">{formatCurrencyBdt(p.expenditureBdt, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {data.report.diaries.length > 0 && (
              <div className="space-y-3 print-break-inside-avoid">
                <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                  Published Officer Field Dispatches ({data.report.diariesCount})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.report.diaries.map((d) => (
                    <div key={d.id} className="p-4 border border-[#DCE8E2] rounded-lg space-y-1.5">
                      <p className="text-xs font-mono text-[#007F78]">
                        {d.entryDate} · {d.projectId} · {d.location}
                      </p>
                      <h3 className="font-serif font-bold text-[#153B3A]">
                        {lang === 'bn' ? d.titleBn : d.titleEn}
                      </h3>
                      <p className="text-xs text-[#536765]">{lang === 'bn' ? d.bodyBn : d.bodyEn}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
