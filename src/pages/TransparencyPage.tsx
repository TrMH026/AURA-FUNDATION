import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';
import { formatCurrencyBdt } from '../shared/auraLogic';

const CONCERN_TYPES = [
  'Child Safeguarding Concern',
  'Sexual Exploitation, Abuse or Harassment (PSEA)',
  'Fraud or Financial Irregularity',
  'Corruption or Bribery',
  'Abuse of Authority or Misconduct',
  'Conflict of Interest',
  'Data Privacy Breach',
  'Other Accountability Concern',
];

export function TransparencyPage({ focusSafeguarding = false }: { focusSafeguarding?: boolean }) {
  const { bootstrap, lang, navigate } = useApp();
  const financial = bootstrap?.financial;
  const projects = bootstrap?.projects || [];
  const legal = bootstrap?.legal;
  const policies = bootstrap?.policies || [];

  // Verification Request Form state
  const [verForm, setVerForm] = useState({
    fullName: '',
    email: '',
    organization: '',
    requesterType: 'Government Institution',
    message: '',
    consentGiven: false,
    honeypot: '',
  });
  const [verResult, setVerResult] = useState<{ trackingCode?: string; error?: string }>({});
  const [verSubmitting, setVerSubmitting] = useState(false);

  // Confidential Safeguarding Concern Form state
  const [safeForm, setSafeForm] = useState({
    concernType: CONCERN_TYPES[0],
    isAnonymous: true,
    reporterName: '',
    reporterContact: '',
    incidentLocation: '',
    incidentDate: '',
    description: '',
    honeypot: '',
  });
  const [safeResult, setSafeResult] = useState<{ referenceCode?: string; error?: string }>({});
  const [safeSubmitting, setSafeSubmitting] = useState(false);

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerSubmitting(true);
    setVerResult({});
    try {
      const res = await botCheckFetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'verification',
          fullName: verForm.fullName,
          email: verForm.email,
          organization: `${verForm.organization} (${verForm.requesterType})`,
          district: 'Institutional Verification',
          subject: `Formal Verification Request — ${verForm.requesterType}`,
          message: verForm.message,
          consentGiven: verForm.consentGiven,
          honeypot: verForm.honeypot,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not submit verification request.');
      setVerResult({ trackingCode: json.trackingCode });
      setVerForm({
        fullName: '',
        email: '',
        organization: '',
        requesterType: 'Government Institution',
        message: '',
        consentGiven: false,
        honeypot: '',
      });
    } catch (err) {
      setVerResult({ error: err instanceof Error ? err.message : 'Submission error.' });
    } finally {
      setVerSubmitting(false);
    }
  };

  const handleSafeguardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSafeSubmitting(true);
    setSafeResult({});
    try {
      const res = await botCheckFetch('/api/safeguarding/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(safeForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not log confidential report.');
      setSafeResult({ referenceCode: json.referenceCode });
      setSafeForm({
        concernType: CONCERN_TYPES[0],
        isAnonymous: true,
        reporterName: '',
        reporterContact: '',
        incidentLocation: '',
        incidentDate: '',
        description: '',
        honeypot: '',
      });
    } catch (err) {
      setSafeResult({ error: err instanceof Error ? err.message : 'Submission error.' });
    } finally {
      setSafeSubmitting(false);
    }
  };

  const finBars = financial
    ? [
        { label: 'Funds Received', value: financial.fundsReceivedBdt, color: '#007F78' },
        { label: 'Funds Committed', value: financial.fundsCommittedBdt, color: '#42B86B' },
        { label: 'Funds Transferred', value: financial.fundsTransferredBdt, color: '#69C682' },
        { label: 'Funds Spent (Actual)', value: financial.fundsSpentBdt, color: '#153B3A' },
        { label: 'Funds Remaining', value: financial.fundsRemainingBdt, color: '#A7D957' },
      ]
    : [];

  const maxFinVal = Math.max(10000, ...finBars.map((b) => b.value));

  return (
    <div className="bg-white flex flex-col">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2] order-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-5">
          <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
            Accountability &amp; Institutional Verification
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {focusSafeguarding
              ? 'Confidential Safeguarding & Report a Concern'
              : 'Transparency, Financial Integrity & Verification'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-2xl leading-relaxed">
            {lang === 'bn'
              ? 'প্রতিটি আর্থিক হিসাব যাচাইকৃত নথি থেকে নেওয়া, আইনি তথ্য সম্পূর্ণ বাস্তবভিত্তিক, এবং প্রতিটি গোপন অভিযোগ কেবল শীর্ষ নেতৃত্বের নিরাপদ ইনবক্সে সংরক্ষিত থাকে।'
              : 'Every number comes from verified records, every registration claim is factual, and every safety report goes privately to senior safeguarding officers.'}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            {[
              { label: lang === 'bn' ? 'নিবন্ধন ও অডিট' : 'Registration & Audits', href: '/verify' },
              { label: lang === 'bn' ? 'পরিচালনা পর্ষদ' : 'Governance & Board', href: '/governance' },
              { label: lang === 'bn' ? 'বার্ষিক প্রতিবেদন' : 'Annual Report', href: '/annual-report' },
              { label: lang === 'bn' ? 'গোপনীয়তা নীতি' : 'Privacy Policy', href: '/privacy' },
              { label: lang === 'bn' ? 'রসিদ যাচাই' : 'Check My Receipt', href: '/my-gift' },
            ].map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => navigate(item.href)}
                className="px-3.5 py-2 text-xs font-semibold bg-white text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] hover:text-[#007F78] rounded-md cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION A: CONFIDENTIAL REPORT A CONCERN (First when routed to /transparency/report-concern, third on /transparency) */}
      <section
        id="safeguarding"
        className={`border-b border-[#DCE8E2] bg-white ${
          focusSafeguarding ? 'order-1' : 'order-3'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#007F78] uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>Confidential Complaint Mechanism</span>
            </div>
            <h2 className="font-serif text-3xl text-[#153B3A]">Report a Concern</h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              Use this private form to report fraud, harassment, abuse, safety risks, or rule violations. You do not have to share your name.
            </p>
            <ol className="grid grid-cols-1 gap-2 text-xs text-[#153B3A] bg-[#F4F9F6] border border-[#DCE8E2] rounded-lg p-4">
              <li>
                <strong>1. Choose what happened:</strong> Pick the category and tell us the place or project if known.
              </li>
              <li>
                <strong>2. Choose anonymity:</strong> Leave your name out, or add a safe contact if you want a reply.
              </li>
              <li>
                <strong>3. Save your code:</strong> Keep the tracking code shown after submitting for private follow-up.
              </li>
            </ol>
            <div className="p-4 bg-white border border-[#DCE8E2] rounded-lg space-y-2 text-xs text-[#536765]">
              <div className="flex items-center gap-1.5 font-semibold text-[#153B3A]">
                <Lock className="w-3.5 h-3.5 text-[#007F78]" aria-hidden="true" />
                <span>How Reports Are Protected</span>
              </div>
              <p className="leading-relaxed">
                Reports are encrypted and never shown on public pages. Only authorized safeguarding officers can read them, and AURA strictly forbids retaliation against anyone reporting in good faith.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <h3 className="text-sm font-semibold text-[#153B3A]">
                Safeguarding &amp; Accountability Policies
              </h3>
              <ul className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-lg bg-white text-xs">
                {policies.map((p) => (
                  <li key={p.id} className="p-3 flex items-center justify-between gap-3">
                    <span className="font-medium text-[#153B3A]">{p.title}</span>
                    <span className="text-[#007F78] shrink-0">{p.approvalStatus}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSafeguardingSubmit}
              className="bg-white border border-[#DCE8E2] rounded-lg p-6 sm:p-8 space-y-5"
            >
              <h3 className="font-serif text-2xl text-[#153B3A]">
                Submit a Confidential Report
              </h3>

              {/* Honeypot anti-spam field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="safe-hp">Leave blank</label>
                <input
                  id="safe-hp"
                  tabIndex={-1}
                  autoComplete="off"
                  value={safeForm.honeypot}
                  onChange={(e) => setSafeForm({ ...safeForm, honeypot: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="concern-type" className="block text-xs font-semibold text-[#153B3A] mb-1.5">
                  Category of Concern *
                </label>
                <select
                  id="concern-type"
                  value={safeForm.concernType}
                  onChange={(e) => setSafeForm({ ...safeForm, concernType: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-[#DCE8E2] rounded-md bg-white text-[#153B3A]"
                >
                  {CONCERN_TYPES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-start gap-2.5 p-3.5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md">
                <input
                  id="safe-anon"
                  type="checkbox"
                  checked={safeForm.isAnonymous}
                  onChange={(e) => setSafeForm({ ...safeForm, isAnonymous: e.target.checked })}
                  className="mt-1 accent-[#007F78]"
                />
                <label htmlFor="safe-anon" className="text-xs sm:text-sm text-[#153B3A] cursor-pointer">
                  <span className="font-semibold">Submit anonymously</span> — Do not record my name or contact details.
                </label>
              </div>

              {!safeForm.isAnonymous && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="safe-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Your Name *
                    </label>
                    <input
                      id="safe-name"
                      type="text"
                      required
                      value={safeForm.reporterName}
                      onChange={(e) => setSafeForm({ ...safeForm, reporterName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="safe-contact" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Safe Contact Email or Phone (Optional)
                    </label>
                    <input
                      id="safe-contact"
                      type="text"
                      value={safeForm.reporterContact}
                      onChange={(e) => setSafeForm({ ...safeForm, reporterContact: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="safe-location" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Location / Project Reference (Optional)
                  </label>
                  <input
                    id="safe-location"
                    type="text"
                    placeholder="District, office, or Project ID"
                    value={safeForm.incidentLocation}
                    onChange={(e) => setSafeForm({ ...safeForm, incidentLocation: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="safe-date" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Approximate Date (Optional)
                  </label>
                  <input
                    id="safe-date"
                    type="date"
                    value={safeForm.incidentDate}
                    onChange={(e) => setSafeForm({ ...safeForm, incidentDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="safe-desc" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Detailed Description of Concern *
                </label>
                <textarea
                  id="safe-desc"
                  rows={4}
                  required
                  value={safeForm.description}
                  onChange={(e) => setSafeForm({ ...safeForm, description: e.target.value })}
                  placeholder="Describe what happened, when, and any relevant context. Please avoid sharing unnecessary personal identity numbers."
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              {safeResult.error && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                  {safeResult.error}
                </div>
              )}

              {safeResult.referenceCode && (
                <div role="status" className="p-4 bg-[#F4F9F6] border border-[#42B86B] rounded-md space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#153B3A]">
                    <CheckCircle2 className="w-4 h-4 text-[#42B86B]" aria-hidden="true" />
                    <span>Confidential Report Logged Securely</span>
                  </div>
                  <p className="text-xs text-[#536765]">
                    Reference Code:{' '}
                    <span className="font-mono font-semibold text-[#007F78]">
                      {safeResult.referenceCode}
                    </span>
                    . Save this code for private follow-up. This report is never visible publicly.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={safeSubmitting}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {safeSubmitting ? 'Logging Confidentially...' : 'Submit Confidential Concern'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* SECTION B: FINANCIAL TRANSPARENCY PORTAL */}
      <section
        id="finance"
        className={`border-b border-[#DCE8E2] ${
          focusSafeguarding ? 'bg-[#F4F9F6] order-2' : 'bg-white order-1'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                Financial Accountability Portal
              </p>
              <h2 className="font-serif text-3xl text-[#153B3A]">
                Money Received, Assigned &amp; Spent
              </h2>
              <p className="text-sm text-[#536765] leading-relaxed">
                We separate cash received, funds reserved for active projects, and money actually spent—so pledged money is never reported as spent cash.
              </p>
            </div>
            <div className="text-xs text-[#536765] tabular-nums">
              <div>Period: {financial?.reportingPeriod}</div>
              <div>Audit Status: {financial?.auditStatus}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Accessible SVG Breakdown Bar Chart */}
            <div className="lg:col-span-6 border border-[#DCE8E2] rounded-lg p-6 space-y-5">
              <h3 className="font-serif text-xl text-[#153B3A]">
                Fund Lifecycle Ledger (BDT)
              </h3>
              <div className="space-y-4">
                {finBars.map((bar) => {
                  const pct = Math.min(100, Math.round((bar.value / maxFinVal) * 100));
                  return (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between text-xs sm:text-sm tabular-nums">
                        <span className="text-[#153B3A] font-medium">{bar.label}</span>
                        <span className="font-mono font-semibold text-[#153B3A]">
                          {formatCurrencyBdt(bar.value, lang)}
                        </span>
                      </div>
                      <div className="w-full h-3 bg-[#F4F9F6] border border-[#DCE8E2] rounded-sm overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{ width: `${bar.value > 0 ? Math.max(4, pct) : 0}%`, backgroundColor: bar.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-[#536765] leading-relaxed pt-2 border-t border-[#DCE8E2]">
                Fund Allocation Policy: Restricted project donations are ring-fenced to their designated Project ID. General foundation fund contributions support core program delivery, safeguarding, monitoring, and essential institutional administration. AURA does not claim “100% direct” ratios unless substantiated by audited accounts.
              </p>
            </div>

            {/* Project-Level Financial Summary Table */}
            <div className="lg:col-span-6 border border-[#DCE8E2] rounded-lg overflow-hidden">
              <div className="p-4 bg-[#F4F9F6] border-b border-[#DCE8E2]">
                <h3 className="font-serif text-xl text-[#153B3A]">
                  Project-Level Financial Summaries
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                  <thead className="border-b border-[#DCE8E2] text-[#536765]">
                    <tr>
                      <th className="p-3 font-semibold">Project ID</th>
                      <th className="p-3 font-semibold text-right">Budget</th>
                      <th className="p-3 font-semibold text-right">Received</th>
                      <th className="p-3 font-semibold text-right">Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE8E2]">
                    {projects.map((p) => (
                      <tr key={p.projectId}>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${p.projectId}`)}
                            className="font-mono font-medium text-[#007F78] hover:underline cursor-pointer"
                          >
                            {p.projectId}
                          </button>
                          <div className="text-xs text-[#536765] truncate max-w-[180px]">{p.titleEn}</div>
                        </td>
                        <td className="p-3 text-right">{formatCurrencyBdt(p.approvedBudgetBdt, lang)}</td>
                        <td className="p-3 text-right font-semibold text-[#007F78]">
                          {formatCurrencyBdt(p.fundingReceivedBdt, lang)}
                        </td>
                        <td className="p-3 text-right">{formatCurrencyBdt(p.expenditureBdt, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C: VERIFY AURA FOUNDATION (INSTITUTIONAL VERIFICATION) */}
      <section
        id="verify"
        className={`border-b border-[#DCE8E2] ${
          focusSafeguarding ? 'bg-white order-3' : 'bg-[#F4F9F6] order-2'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#007F78] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Public Institutional Verification Record</span>
            </div>
            <h2 className="font-serif text-3xl text-[#153B3A]">Verify AURA Foundation</h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              Designed for government institutions, grant-making agencies, banks, corporate CSR officers, international NGOs, researchers, and media. Only verified records from certified MOA and registration documents are published; personal NID numbers, private home addresses, and signatures are never disclosed publicly.
            </p>

            <dl className="bg-white border border-[#DCE8E2] rounded-lg divide-y divide-[#DCE8E2] text-sm">
              {[
                ['Full Registered Name', legal?.fullRegisteredName],
                ['Short Name', legal?.shortName],
                ['Legal Form', legal?.legalForm],
                ['Registration Authority', legal?.registrationAuthority],
                ['Registration Number', legal?.registrationNumber],
                ['Registration Date', legal?.registrationDate],
                ['Registered Office', legal?.registeredOffice],
                ['Operational Area', legal?.operationalArea],
                ['NGO Affairs Bureau Status', legal?.ngoabStatus],
                ['Tax Exemption Status', legal?.taxExemptionStatus],
                ['External Audit Status', legal?.auditStatus],
                ['Verification Desk Email', legal?.verificationEmail],
              ].map(([dt, dd]) => (
                <div key={String(dt)} className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <dt className="sm:col-span-5 text-[#536765] font-medium">{dt}</dt>
                  <dd className="sm:col-span-7 text-[#153B3A] font-medium">{dd || 'Pending Administrative Entry'}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleVerificationSubmit}
              className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4"
            >
              <h3 className="font-serif text-2xl text-[#153B3A]">
                Formal Verification Request
              </h3>
              <p className="text-xs text-[#536765] leading-relaxed">
                Request certified copies of redacted MOA/Rules, institutional bank verification letters, or governance due-diligence briefs.
              </p>

              <div className="hidden" aria-hidden="true">
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={verForm.honeypot}
                  onChange={(e) => setVerForm({ ...verForm, honeypot: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="ver-type" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Institution Category *
                </label>
                <select
                  id="ver-type"
                  value={verForm.requesterType}
                  onChange={(e) => setVerForm({ ...verForm, requesterType: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
                >
                  {[
                    'Government Institution',
                    'Grant-Making Agency',
                    'Bank / Financial Institution',
                    'Corporate Partner',
                    'International NGO',
                    'Academic / Researcher',
                    'Media / Press',
                  ].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ver-org" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Organization Name *
                </label>
                <input
                  id="ver-org"
                  type="text"
                  required
                  value={verForm.organization}
                  onChange={(e) => setVerForm({ ...verForm, organization: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="ver-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Contact Person Full Name *
                </label>
                <input
                  id="ver-name"
                  type="text"
                  required
                  value={verForm.fullName}
                  onChange={(e) => setVerForm({ ...verForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="ver-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Official Email *
                </label>
                <input
                  id="ver-email"
                  type="email"
                  required
                  value={verForm.email}
                  onChange={(e) => setVerForm({ ...verForm, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="ver-msg" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Documents / Details Requested *
                </label>
                <textarea
                  id="ver-msg"
                  rows={3}
                  required
                  value={verForm.message}
                  onChange={(e) => setVerForm({ ...verForm, message: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div className="flex items-start gap-2">
                <input
                  id="ver-consent"
                  type="checkbox"
                  checked={verForm.consentGiven}
                  onChange={(e) => setVerForm({ ...verForm, consentGiven: e.target.checked })}
                  className="mt-1 accent-[#007F78]"
                />
                <label htmlFor="ver-consent" className="text-xs text-[#536765] cursor-pointer">
                  I consent to AURA Foundation recording this verification request solely to respond to our institutional due-diligence inquiry.
                </label>
              </div>

              {verResult.error && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                  {verResult.error}
                </div>
              )}

              {verResult.trackingCode && (
                <div role="status" className="p-3 bg-[#F4F9F6] border border-[#42B86B] rounded text-xs text-[#153B3A]">
                  Verification request logged. Tracking ID:{' '}
                  <span className="font-mono font-semibold text-[#007F78]">{verResult.trackingCode}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={verSubmitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {verSubmitting ? 'Submitting...' : 'Submit Verification Request'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* SECTION D: PRIVACY, COOKIE, DATA RETENTION & DONATION REFUND NOTICES */}
      <section id="privacy" className="bg-[#F4F9F6] order-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <h2 className="font-serif text-2xl text-[#153B3A]">
            Privacy, Data Protection, Cookie &amp; Donation Refund Notices
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm text-[#536765] leading-relaxed">
            <div className="p-5 border border-[#DCE8E2] rounded-lg space-y-2">
              <h3 className="font-semibold text-[#153B3A]">Privacy &amp; Data Minimization</h3>
              <p>
                AURA Foundation collects only the minimum personal information necessary to process donations, issue receipts, coordinate volunteers, or respond to formal inquiries. Donor contact details and beneficiary identities are never published publicly.
              </p>
            </div>
            <div className="p-5 border border-[#DCE8E2] rounded-lg space-y-2">
              <h3 className="font-semibold text-[#153B3A]">Cookie &amp; Analytics Governance</h3>
              <p>
                This platform operates without invasive third-party ad tracking cookies. Administrative authentication tokens remain strictly in-memory during active sessions.
              </p>
            </div>
            <div className="p-5 border border-[#DCE8E2] rounded-lg space-y-2">
              <h3 className="font-semibold text-[#153B3A]">Donation Refund &amp; Cancellation</h3>
              <p>
                Donors may request correction or cancellation of duplicate or erroneous contributions within 14 calendar days by providing their unique Donation Reference Code to our Finance Desk.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
