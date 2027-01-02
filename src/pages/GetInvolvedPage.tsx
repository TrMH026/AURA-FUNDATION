import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';
import { NewsletterSignupBox } from '../components/NewsletterSignupBox';
import { ScrollRevealNumber } from '../components/ScrollReveal';
import { SocialConnectBar } from '../components/SocialConnectBar';

const FORM_CHANNELS = [
  { id: 'volunteer', label: 'Volunteer Registration', purpose: 'Join community field volunteering across Bangladesh.' },
  { id: 'professional-volunteer', label: 'Professional Volunteering', purpose: 'Contribute legal, medical, M&E, finance, or technical expertise.' },
  { id: 'membership', label: 'Foundation Membership', purpose: 'Inquire about AURA Foundation general or life membership eligibility under the MOA.' },
  { id: 'careers', label: 'Careers & Fellowships', purpose: 'Apply for field officer, finance, M&E, or programme coordination roles with an optional PDF CV.' },
  { id: 'internship', label: 'Student Internship', purpose: 'Apply for structured development research or field internships.' },
  { id: 'community', label: 'Community Participation', purpose: 'Propose local needs assessments or community collaboration.' },
  { id: 'partnership', label: 'Partnership Inquiry', purpose: 'Explore joint program implementation with local or international NGOs.' },
  { id: 'institutional-funding', label: 'Institutional & CSR Funding', purpose: 'Discuss government funding, foundation grants, or CSR proposals.' },
  { id: 'media', label: 'Media & Press Inquiry', purpose: 'Official statements, field story permissions, and press resources.' },
  { id: 'contact', label: 'General Contact', purpose: 'Reach AURA Foundation’s administrative and coordination desk.' },
] as const;

export function GetInvolvedPage({ defaultChannel = 'volunteer' }: { defaultChannel?: string }) {
  const { bootstrap, lang, navigate } = useApp();
  const legal = bootstrap?.legal;
  const projects = bootstrap?.projects || [];
  const approvedHoursTotal = bootstrap?.verifiedSummary?.approvedVolunteerHours || 0;
  const approvedVolunteerLogs = bootstrap?.volunteerLogs || [];

  const [channel, setChannel] = useState<string>(defaultChannel);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    organization: '',
    district: '',
    subject: '',
    message: '',
    consentGiven: false,
    honeypot: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ trackingCode?: string; error?: string }>({});
  const [cvAttachment, setCvAttachment] = useState<{ name: string; base64: string; sizeKb: number } | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);

  // Volunteer Hours Log submission state
  const [hourForm, setHourForm] = useState({
    volunteerName: '',
    volunteerEmail: '',
    projectId: '',
    district: 'Dhaka',
    activityTitle: '',
    activityDate: new Date().toISOString().slice(0, 10),
    hours: '3',
    notes: '',
    consentGiven: false,
    honeypot: '',
  });
  const [hourSubmitting, setHourSubmitting] = useState(false);
  const [hourResult, setHourResult] = useState<{ message?: string; error?: string }>({});

  useEffect(() => {
    setChannel(defaultChannel);
    setResult({});
    setCvAttachment(null);
    setCvError(null);
  }, [defaultChannel]);

  const activeChannelMeta = FORM_CHANNELS.find((c) => c.id === channel) || FORM_CHANNELS[0];

  const handleCvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setCvError(null);
    if (!file) {
      setCvAttachment(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setCvError('Only PDF documents (.pdf) are accepted for CV / supporting attachments.');
      setCvAttachment(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCvError('PDF attachment must be 5 MB or smaller.');
      setCvAttachment(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCvAttachment({
        name: file.name,
        base64: String(reader.result || ''),
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
    };
    reader.onerror = () => setCvError('Could not read the selected PDF file.');
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult({});
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: channel,
          ...form,
          attachmentBase64: cvAttachment?.base64 || undefined,
          attachmentName: cvAttachment?.name || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not submit inquiry.');
      setResult({ trackingCode: json.trackingCode });
      setCvAttachment(null);
      setCvError(null);
      setForm({
        fullName: '',
        email: '',
        organization: '',
        district: '',
        subject: '',
        message: '',
        consentGiven: false,
        honeypot: '',
      });
    } catch (err) {
      setResult({ error: err instanceof Error ? err.message : 'Submission error.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogHours = async (e: React.FormEvent) => {
    e.preventDefault();
    setHourSubmitting(true);
    setHourResult({});
    try {
      const res = await fetch('/api/volunteer-hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...hourForm,
          projectId: hourForm.projectId || null,
          hours: Number(hourForm.hours),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not submit volunteer hours.');
      setHourResult({
        message:
          json.message ||
          'Volunteer hours recorded as Pending. Only administrator-approved hours count toward the public Community Hours total.',
      });
      setHourForm({
        volunteerName: '',
        volunteerEmail: '',
        projectId: '',
        district: 'Dhaka',
        activityTitle: '',
        activityDate: new Date().toISOString().slice(0, 10),
        hours: '3',
        notes: '',
        consentGiven: false,
        honeypot: '',
      });
    } catch (err) {
      setHourResult({ error: err instanceof Error ? err.message : 'Submission failed.' });
    } finally {
      setHourSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
            {lang === 'bn' ? 'স্বেচ্ছাসেবা, অনুদান ও প্রাতিষ্ঠানিক অংশীদারিত্ব' : 'Participation, Grants & Institutional Partnerships'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {defaultChannel === 'contact'
              ? lang === 'bn'
                ? 'অরা ফাউন্ডেশনের সাথে যোগাযোগ করুন'
                : 'Contact AURA Foundation'
              : lang === 'bn'
                ? 'যুক্ত হোন ও অংশীদার হন'
                : 'Get Involved & Partner with AURA'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            Dedicated pathways for community volunteers, skilled professionals, students, government agencies, institutional grant-makers, corporate CSR teams, and media.
          </p>
          <SocialConnectBar variant="standard" includeEmail showLabel className="mt-5" />
        </div>
      </section>

      {/* GOVERNMENT FUNDING & INTERNATIONAL PARTNERSHIPS READINESS */}
      <section id="partnerships" className="border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-[#007F78] uppercase tracking-wider">
              Institutional Funding &amp; Collaboration Readiness
            </p>
            <h2 className="editorial-headline text-3xl font-bold text-[#153B3A]">
              Government Grants, CSR &amp; International Partnerships
            </h2>
            <p className="text-sm text-[#536765] leading-relaxed">
              AURA Foundation structures its project proposals, monitoring frameworks, and financial ledgers for future alignment with the Sustainable Development Goals (SDGs), Results-Based Management (RBM), international safeguarding standards, and the International Aid Transparency Initiative (IATI). We do not claim formal IATI membership or statutory approvals until formally completed.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm">
              {[
                'Government Development Funding Opportunities',
                'Institutional & Philanthropic Grants',
                'Corporate Social Responsibility (CSR) Programs',
                'University & Research Collaborations',
                'Joint Community Project Implementation',
                'Technical Assistance & Professional Exchange',
              ].map((item) => (
                <div key={item} className="p-3.5 border border-[#DCE8E2] rounded-md text-[#153B3A] font-medium">
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-lg p-6 space-y-4">
            <h3 className="editorial-headline text-2xl font-bold text-[#153B3A]">
              Institutional Profile Brief
            </h3>
            <p className="text-xs sm:text-sm text-[#536765] leading-relaxed">
              Print or open our dedicated Partner Portal for organizational profiles, concept notes, logo kits, and formal proposal requests.
            </p>
            <dl className="text-xs space-y-2 border-y border-[#DCE8E2] py-3 text-[#536765]">
              <div>
                <dt className="font-semibold text-[#153B3A]">Registered Office</dt>
                <dd>{legal?.registeredOffice}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#153B3A]">Verification &amp; Grants Email</dt>
                <dd className="font-mono text-[#007F78]">{legal?.verificationEmail}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#153B3A]">Telephone</dt>
                <dd>{legal?.generalPhone}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2 no-print">
              <button
                type="button"
                onClick={() => navigate('/partners')}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
              >
                Open Partner Portal
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#153B3A] bg-white border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print Brief</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* VOLUNTEER HOURS LOG & PUBLIC COMMUNITY HOURS COUNTER */}
      <section id="hours" className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007F78] uppercase tracking-wider">
                <Clock className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'bn' ? 'স্বেচ্ছাসেবক শ্রমঘণ্টা লগ' : 'Verified Community Engagement'}</span>
              </div>
              <h2 className="editorial-headline text-3xl font-bold text-[#153B3A]">
                {lang === 'bn' ? 'স্বেচ্ছাসেবক শ্রমঘণ্টা লগ ও মোট অনুমোদিত ঘণ্টা' : 'Volunteer Hours Log'}
              </h2>
              <p className="text-sm text-[#536765] leading-relaxed">
                {lang === 'bn'
                  ? 'স্বেচ্ছাসেবকরা তাদের কাজের সময় জমা দিতে পারেন। অ্যাডমিনিস্ট্রেটর যাচাই করে অনুমোদন করার পরই কেবল তা সার্বজনীন মোট কমিউনিটি ঘণ্টায় যুক্ত হয়।'
                  : 'Volunteers submit their field or professional hours and activity summaries. Administrators review each entry, and strictly approved hours count toward the public Community Hours counter.'}
              </p>
            </div>
            <div className="bg-white border border-[#DCE8E2] rounded-lg px-5 py-4 text-right">
              <div className="text-xs font-semibold text-[#536765]">
                {lang === 'bn' ? 'অনুমোদিত কমিউনিটি ঘণ্টা' : 'Approved Community Hours'}
              </div>
              <div className="font-serif text-3xl font-bold text-[#007F78] tabular-nums mt-0.5">
                <ScrollRevealNumber value={approvedHoursTotal} /> hrs
              </div>
              <div className="text-[11px] text-[#536765] mt-0.5">
                {lang === 'bn' ? 'কেবল অনুমোদিত লগ গণনা করা হয়' : 'Admin-verified logs only'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleLogHours}
              className="lg:col-span-6 bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4"
            >
              <h3 className="editorial-headline text-xl font-bold text-[#153B3A]">
                {lang === 'bn' ? 'স্বেচ্ছাসেবার ঘণ্টা জমা দিন' : 'Submit Volunteer Hours for Approval'}
              </h3>

              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-label="Leave blank"
                value={hourForm.honeypot}
                onChange={(e) => setHourForm({ ...hourForm, honeypot: e.target.value })}
                aria-hidden="true"
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vh-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Volunteer Name *
                  </label>
                  <input
                    id="vh-name"
                    required
                    value={hourForm.volunteerName}
                    onChange={(e) => setHourForm({ ...hourForm, volunteerName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="vh-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Private Email (Never Public) *
                  </label>
                  <input
                    id="vh-email"
                    type="email"
                    required
                    value={hourForm.volunteerEmail}
                    onChange={(e) => setHourForm({ ...hourForm, volunteerEmail: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="vh-proj" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Project (Optional)
                  </label>
                  <select
                    id="vh-proj"
                    value={hourForm.projectId}
                    onChange={(e) => setHourForm({ ...hourForm, projectId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
                  >
                    <option value="">General Foundation Support</option>
                    {projects.map((p) => (
                      <option key={p.projectId} value={p.projectId}>
                        {p.projectId} — {p.district}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="vh-dist" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    District
                  </label>
                  <input
                    id="vh-dist"
                    value={hourForm.district}
                    onChange={(e) => setHourForm({ ...hourForm, district: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="vh-date" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Activity Date *
                  </label>
                  <input
                    id="vh-date"
                    type="date"
                    required
                    value={hourForm.activityDate}
                    onChange={(e) => setHourForm({ ...hourForm, activityDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="vh-hours" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Hours Served (0.5–24) *
                  </label>
                  <input
                    id="vh-hours"
                    type="number"
                    min={0.5}
                    max={24}
                    step={0.5}
                    required
                    value={hourForm.hours}
                    onChange={(e) => setHourForm({ ...hourForm, hours: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="vh-title" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Activity Performed *
                </label>
                <input
                  id="vh-title"
                  required
                  placeholder="e.g. Facilitated weekend reading session"
                  value={hourForm.activityTitle}
                  onChange={(e) => setHourForm({ ...hourForm, activityTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="vh-notes" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Brief Activity Notes (Do not include beneficiary PII)
                </label>
                <textarea
                  id="vh-notes"
                  rows={2}
                  value={hourForm.notes}
                  onChange={(e) => setHourForm({ ...hourForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-[#536765] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hourForm.consentGiven}
                  onChange={(e) => setHourForm({ ...hourForm, consentGiven: e.target.checked })}
                  className="mt-0.5 accent-[#007F78]"
                />
                <span>
                  I confirm these hours are accurate. My email remains private; upon approval, only my first/display name, district, activity summary, and hours appear in the public log.
                </span>
              </label>

              {hourResult.error && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                  {hourResult.error}
                </div>
              )}
              {hourResult.message && (
                <div role="status" className="p-3 bg-[#F4F9F6] border border-[#42B86B] rounded text-xs text-[#153B3A]">
                  {hourResult.message}
                </div>
              )}

              <button
                type="submit"
                disabled={hourSubmitting}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {hourSubmitting ? 'Submitting...' : 'Submit Volunteer Hours'}
              </button>
            </form>

            <div className="lg:col-span-6 bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
              <h3 className="editorial-headline text-xl font-bold text-[#153B3A]">
                {lang === 'bn' ? 'সাম্প্রতিক অনুমোদিত স্বেচ্ছাসেবা কার্যক্রম' : 'Recent Approved Community Hours'}
              </h3>
              {approvedVolunteerLogs.length === 0 ? (
                <p className="text-sm text-[#536765]">
                  {lang === 'bn'
                    ? 'এখনো কোনো অনুমোদিত শ্রমঘণ্টা প্রকাশিত হয়নি। প্রথম স্বেচ্ছাসেবা লগ জমা দিন!'
                    : 'No approved volunteer hour entries published yet. Submit a log to enter coordinator review.'}
                </p>
              ) : (
                <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
                  {approvedVolunteerLogs.map((entry) => (
                    <div key={entry.id} className="p-3.5 flex items-start justify-between gap-3 text-xs sm:text-sm">
                      <div>
                        <div className="font-semibold text-[#153B3A]">{entry.activityTitle}</div>
                        <div className="text-xs text-[#536765] mt-0.5">
                          {entry.volunteerName} · {entry.district} · {entry.activityDate}
                          {entry.projectId ? ` · ${entry.projectId}` : ''}
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-[#007F78] whitespace-nowrap">
                        {entry.hours} hrs
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* PURPOSE-BUILT PARTICIPATION & CONTACT FORMS */}
      <section id="forms" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Channel Selector */}
          <div className="lg:col-span-4 space-y-2" role="tablist" aria-label="Inquiry and registration forms">
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A] mb-3">Select Purpose</h2>
            {FORM_CHANNELS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={channel === ch.id}
                onClick={() => {
                  setChannel(ch.id);
                  setResult({});
                }}
                className={`w-full text-left p-3.5 rounded-md border transition-colors cursor-pointer ${
                  channel === ch.id
                    ? 'border-[#007F78] bg-[#F4F9F6] text-[#153B3A]'
                    : 'border-[#DCE8E2] bg-white text-[#536765] hover:text-[#153B3A]'
                }`}
              >
                <div className="text-sm font-semibold text-[#153B3A]">{ch.label}</div>
                <div className="text-xs text-[#536765] mt-0.5">{ch.purpose}</div>
              </button>
            ))}

            <div className="mt-5 p-4 bg-[#F4F9F6] border border-[#DCE8E2] rounded-lg space-y-2.5">
              <div className="text-xs font-semibold text-[#153B3A]">
                {lang === 'bn' ? 'সরাসরি যোগাযোগ ও সোশ্যাল মিডিয়া' : 'Direct Email, WhatsApp & Social'}
              </div>
              <p className="text-xs text-[#536765]">
                {legal?.verificationEmail || 'verification@aurafoundation.org.bd'}
              </p>
              <SocialConnectBar variant="standard" includeEmail />
            </div>
          </div>

          {/* Active Form */}
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              className="border border-[#DCE8E2] rounded-lg p-6 sm:p-8 space-y-5 bg-white"
            >
              <div className="space-y-1 pb-4 border-b border-[#DCE8E2]">
                <h3 className="editorial-headline text-2xl font-bold text-[#153B3A]">{activeChannelMeta.label}</h3>
                <p className="text-sm text-[#536765]">{activeChannelMeta.purpose}</p>
              </div>

              {/* Anti-spam honeypot */}
              <div className="hidden" aria-hidden="true">
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  aria-label="Leave blank"
                  value={form.honeypot}
                  onChange={(e) => setForm({ ...form, honeypot: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sub-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="sub-name"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="sub-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Email Address *
                  </label>
                  <input
                    id="sub-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sub-org" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Organization / University (Optional)
                  </label>
                  <input
                    id="sub-org"
                    type="text"
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="sub-district" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    District / Location (Optional)
                  </label>
                  <input
                    id="sub-district"
                    type="text"
                    placeholder="e.g. Dhaka, Gazipur, Satkhira"
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sub-subject" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Subject / Area of Interest
                </label>
                <input
                  id="sub-subject"
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Briefly state your focus area or program interest"
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="sub-message" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Details / Skills / Proposal Summary *
                </label>
                <textarea
                  id="sub-message"
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div className="p-3.5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="sub-cv-pdf" className="text-xs font-semibold text-[#153B3A]">
                    Optional PDF CV / Supporting Proposal (Max 5 MB, Stored Privately)
                  </label>
                  {cvAttachment && (
                    <button
                      type="button"
                      onClick={() => {
                        setCvAttachment(null);
                        setCvError(null);
                      }}
                      className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      Remove PDF
                    </button>
                  )}
                </div>
                <input
                  id="sub-cv-pdf"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleCvFileChange}
                  className="block w-full text-xs text-[#536765] file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-[#DCE8E2] file:text-xs file:font-semibold file:bg-white file:text-[#153B3A] hover:file:border-[#007F78]"
                />
                {cvAttachment && (
                  <p className="text-xs text-[#007F78] font-medium">
                    Attached: {cvAttachment.name} ({cvAttachment.sizeKb} KB)
                  </p>
                )}
                {cvError && (
                  <p role="alert" className="text-xs text-red-700">
                    {cvError}
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2.5 p-3.5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md">
                <input
                  id="sub-consent"
                  type="checkbox"
                  checked={form.consentGiven}
                  onChange={(e) => setForm({ ...form, consentGiven: e.target.checked })}
                  className="mt-1 accent-[#007F78]"
                />
                <label htmlFor="sub-consent" className="text-xs text-[#536765] leading-relaxed cursor-pointer">
                  <strong className="text-[#153B3A]">Privacy &amp; Consent Notice:</strong> I consent to AURA Foundation collecting only this submitted information for reviewing and responding to my request. Personal data is never sold or displayed publicly.
                </label>
              </div>

              {result.error && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                  {result.error}
                </div>
              )}

              {result.trackingCode && (
                <div role="status" className="p-4 bg-[#F4F9F6] border border-[#42B86B] rounded-md space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#153B3A]">
                    <CheckCircle2 className="w-4 h-4 text-[#42B86B]" aria-hidden="true" />
                    <span>Submission Received &amp; Tracked</span>
                  </div>
                  <p className="text-xs text-[#536765]">
                    Tracking Reference:{' '}
                    <span className="font-mono font-semibold text-[#007F78]">
                      {result.trackingCode}
                    </span>
                    . Our coordination desk will review your submission via the Admin Portal.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {submitting ? 'Submitting...' : `Submit ${activeChannelMeta.label}`}
              </button>
            </form>
          </div>
        </div>

        <NakshiKanthaDivider label={lang === 'bn' ? 'মাসিক নিউজলেটার' : 'Monthly Institutional Digest'} />

        <div className="max-w-3xl mx-auto">
          <NewsletterSignupBox />
        </div>
      </section>
    </div>
  );
}
