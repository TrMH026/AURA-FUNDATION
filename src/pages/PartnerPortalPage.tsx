import React, { useState } from 'react';
import { Briefcase, CheckCircle2, Download, FileText, Image as ImageIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';
import { PartnerCard } from '../components/PartnerCard';
import { isSafeUrl } from '../shared/auraLogic';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

export function PartnerPortalPage() {
  const { bootstrap, lang, navigate } = useApp();
  const documents = bootstrap?.documents || [];
  const legal = bootstrap?.legal;
  const partners = bootstrap?.partners || [];

  const partnerDocs = documents.filter((d) =>
    ['Organizational Profile', 'Project Proposals', 'Annual Reports'].includes(d.category),
  );

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    organization: '',
    district: 'Dhaka',
    subject: '',
    message: '',
    consentGiven: false,
    honeypot: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setTrackingCode(null);
    try {
      const res = await botCheckFetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'institutional-funding',
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Proposal request failed.');
      setTrackingCode(data.trackingCode);
      setForm({
        fullName: '',
        email: '',
        organization: '',
        district: 'Dhaka',
        subject: '',
        message: '',
        consentGiven: false,
        honeypot: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn' ? 'প্রাতিষ্ঠানিক দাতা ও অংশীদার পোর্টাল' : 'Institutional Funders, CSR & Co-Implementation'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'পার্টনার পোর্টাল, প্রোফাইল ও প্রস্তাবনা অনুরোধ' : 'Partner Portal, Concept Notes & Proposal Desk'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            Access AURA Foundation’s downloadable organizational profile, brand logo kit, project concept notes, and formal proposal request channel.
          </p>
        </div>
      </section>

      {partners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-4">
          <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
            {lang === 'bn' ? 'আমাদের অংশীদার' : 'Our Partners'}
          </h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 border-y border-[#DCE8E2]">
            {partners.map((p) => (
              <PartnerCard key={p.id} partner={p} />
            ))}
          </ul>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left 6 Cols: Downloadable Kits & Concept Notes */}
        <div className="lg:col-span-6 space-y-6">
          <div className="border border-[#DCE8E2] rounded-xl p-6 space-y-4 bg-[#F4F9F6]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#153B3A]">
              <ImageIcon className="w-4 h-4 text-[#007F78]" />
              <span>AURA Brand Logo Kit &amp; Institutional Profile</span>
            </div>
            <div className="flex items-center gap-4 bg-white p-4 rounded-lg border border-[#DCE8E2]">
              <img
                src="/assets/aura-logo.png"
                alt="Official AURA Foundation Emblem"
                className="w-16 h-16 object-contain rounded border border-[#DCE8E2] p-1"
              />
              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-[#153B3A]">Official Emblem (High-Res PNG)</p>
                <p className="text-[#536765]">Authorized for co-branded institutional reports and grant materials.</p>
                <a
                  href="/assets/aistudio/aura_6074856b.png"
                  download="aura-foundation-logo.png"
                  className="inline-flex items-center gap-1 font-semibold text-[#007F78] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Logo PNG</span>
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs pt-1">
              <button
                type="button"
                onClick={() => navigate('/verify')}
                className="px-3.5 py-2 bg-white border border-[#DCE8E2] hover:border-[#007F78] rounded font-medium text-[#153B3A] cursor-pointer"
              >
                Inspect Registration &amp; Audits →
              </button>
              <button
                type="button"
                onClick={() => navigate('/annual-report')}
                className="px-3.5 py-2 bg-white border border-[#DCE8E2] hover:border-[#007F78] rounded font-medium text-[#153B3A] cursor-pointer"
              >
                View Database Annual Report →
              </button>
            </div>
          </div>

          <NakshiKanthaDivider label="Concept Notes & Organizational Briefs" />

          <div className="space-y-3">
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#007F78]" />
              <span>Available Institutional Briefs &amp; Concept Notes</span>
            </h2>
            {partnerDocs.length === 0 ? (
              <p className="text-sm text-[#536765]">Concept notes are published directly via the Admin Document Desk.</p>
            ) : (
              <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-xl">
                {partnerDocs.map((doc) => (
                  <div key={doc.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono text-[#007F78]">
                      <span>{doc.category}</span>
                      <span>{doc.publicationDate}</span>
                    </div>
                    <h3 className="font-semibold text-sm text-[#153B3A]">{doc.title}</h3>
                    <p className="text-xs text-[#536765]">{doc.summary}</p>
                    {doc.fileUrl && isSafeUrl(doc.fileUrl) ? (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#007F78] hover:underline pt-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download PDF ({doc.version})</span>
                      </a>
                    ) : (
                      <span className="inline-block text-xs font-mono text-[#536765] pt-1">
                        Request tailored PDF copy via form →
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 6 Cols: Rate-limited Proposal Request Form with Honeypot & Consent */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="border border-[#DCE8E2] rounded-xl p-6 sm:p-8 space-y-5 bg-white"
          >
            <div className="flex items-center gap-2 text-[#007F78] font-semibold text-sm">
              <Briefcase className="w-4 h-4" />
              <span>Request a Tailored Grant or CSR Proposal</span>
            </div>
            <p className="text-xs text-[#536765]">
              Submit an institutional request for full project concept notes, logical frameworks (LogFrames), or co-funding due diligence. Contact Email: {legal?.verificationEmail || 'contact@aurafoundation.org.bd'}
            </p>

            {trackingCode ? (
              <div className="p-4 rounded-lg bg-[#F4F9F6] border border-[#42B86B] space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#153B3A]">
                  <CheckCircle2 className="w-5 h-5 text-[#42B86B]" />
                  <span>Proposal Request Logged</span>
                </div>
                <p className="text-xs text-[#536765]">
                  Reference Tracking Code: <strong className="font-mono text-[#007F78]">{trackingCode}</strong>
                </p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-label="Leave blank"
                  value={form.honeypot}
                  onChange={(e) => setForm({ ...form, honeypot: e.target.value })}
                  aria-hidden="true"
                  className="hidden"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="partner-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Focal Contact Name *
                    </label>
                    <input
                      id="partner-name"
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="partner-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Official Email *
                    </label>
                    <input
                      id="partner-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="partner-org" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Organization / Donor Agency *
                    </label>
                    <input
                      id="partner-org"
                      type="text"
                      required
                      value={form.organization}
                      onChange={(e) => setForm({ ...form, organization: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="partner-subject" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Focus Pillar / District *
                    </label>
                    <input
                      id="partner-subject"
                      type="text"
                      required
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="e.g. Char Education or Climate Adaptation"
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="partner-msg" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Proposal Scope, Grant Window &amp; Requirements *
                  </label>
                  <textarea
                    id="partner-msg"
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-[#536765] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consentGiven}
                    onChange={(e) => setForm({ ...form, consentGiven: e.target.checked })}
                    className="mt-0.5 accent-[#007F78]"
                  />
                  <span>
                    I consent to AURA Foundation storing this inquiry strictly for partnership evaluation under our{' '}
                    <button type="button" onClick={() => navigate('/privacy')} className="text-[#007F78] underline cursor-pointer">
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>

                {error && <p className="text-xs text-red-700">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 text-sm font-semibold bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 text-white rounded-md cursor-pointer"
                >
                  {submitting ? 'Submitting Proposal Request...' : 'Request Tailored Concept Note / Proposal'}
                </button>
              </>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
