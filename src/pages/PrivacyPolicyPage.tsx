import React from 'react';
import { Lock, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

export function PrivacyPolicyPage() {
  const { bootstrap, lang, navigate } = useApp();
  const legal = bootstrap?.legal;

  const dataRows = [
    {
      category: lang === 'bn' ? 'দাতার তথ্য (Donor Records)' : 'Donor & Receipt Records',
      stored: 'Donor display name (or "Anonymous"), email address, optional phone, currency, BDT amount, reference code, gift occasion & optional honouree name/email.',
      purpose: 'Server-side verification, official receipt delivery, /my-gift lookup & monthly sustainer cancellation, and external statutory audit trail.',
      retention: '7 years (statutory financial audit retention), or anonymized earlier upon verified request where legally permissible.',
      publicExposure: 'NEVER published publicly unless donor explicitly ticks public acknowledgment consent. Honouree emails and donor emails are strictly private.',
    },
    {
      category: lang === 'bn' ? 'স্বেচ্ছাসেবী ও শ্রমঘণ্টা লগ' : 'Volunteer & Community Hours Logs',
      stored: 'Volunteer name, private email address, district, project ID, activity title, date, and approved hours.',
      purpose: 'Administrator review and calculation of the verified public Community Hours total.',
      retention: '3 years or deleted within 14 days of deletion request.',
      publicExposure: 'Email addresses are NEVER exposed publicly or sent to AI indexes.',
    },
    {
      category: lang === 'bn' ? 'মাসিক নিউজলেটার (Newsletter)' : 'Monthly Digest Newsletter',
      stored: 'Strictly email address and ISO consent date (no tracking pixels, no names, no profiling).',
      purpose: 'Double opt-in confirmation and sending one project update + one financial summary per month.',
      retention: 'Until one-click unsubscribe or deletion request.',
      publicExposure: 'Strictly confidential; excluded from all public APIs and AI retrieval.',
    },
    {
      category: lang === 'bn' ? 'গোপন সেফগার্ডিং অভিযোগ' : 'Safeguarding & Ethics Reports',
      stored: 'Reference code, concern type, optional reporter details (may be anonymous), incident summary.',
      purpose: 'Confidential ethics and safeguarding escalation by designated Executive Committee focal officers.',
      retention: 'Restricted encrypted archive under Safeguarding Policy.',
      publicExposure: 'Strictly confidential; invisible to public endpoints, partners, and AI systems.',
    },
    {
      category: lang === 'bn' ? 'পাবলিক তথ্য সহায়ক (Q&A)' : 'Public Q&A Assistant Usage',
      stored: 'Aggregate question length, source count, monthly token budget counter (no user IPs in persistent DB logs, no personal profiles).',
      purpose: 'Cost-cap governance and service reliability.',
      retention: 'Rolling monthly operational totals.',
      publicExposure: 'AI answers strictly from published pages, projects, field diaries, and public legal records.',
    },
    {
      category: lang === 'bn' ? 'ব্রাউজার স্টোরেজ ও ফন্ট' : 'Browser Storage & Fonts',
      stored: 'No cookies. Your answer to the privacy choices banner is kept in your own browser. If you agree: a note that you closed the announcement, and fonts loaded from Google, which receives your IP address. If you press play on a gallery video, the video service (such as YouTube or Vimeo) receives your IP address and may store data in your browser.',
      purpose: 'Remembering your choice, not repeating the announcement, and showing the site in its own typeface.',
      retention: 'The answer stays until you clear your browser data; the announcement note until you close the tab. Change it anytime under “Privacy choices” in the footer.',
      publicExposure: 'AURA never receives these notes. No analytics or advertising trackers are used.',
    },
  ];

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn' ? 'তথ্য সুরক্ষা ও গোপনীয়তা নীতি' : 'Donor, Volunteer & Beneficiary Data Protection'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'গোপনীয়তা নীতি ও তথ্য মুছে ফেলার অধিকার' : 'Privacy Policy & Data Governance'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            AURA Foundation follows a strict data-minimization charter: we store only what is required for financial accountability, safeguarding, and consented communication—and we explain below what is stored, why, for how long, and how to delete it.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="overflow-x-auto border border-[#DCE8E2] rounded-xl">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2] text-[#153B3A]">
              <tr>
                <th className="p-4">Record Category</th>
                <th className="p-4">Exact Fields Stored</th>
                <th className="p-4">Purpose</th>
                <th className="p-4">Retention &amp; Visibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE8E2]">
              {dataRows.map((row) => (
                <tr key={row.category} className="align-top">
                  <td className="p-4 font-semibold text-[#153B3A] whitespace-nowrap">{row.category}</td>
                  <td className="p-4 text-[#536765]">{row.stored}</td>
                  <td className="p-4 text-[#536765]">{row.purpose}</td>
                  <td className="p-4 text-[#536765] space-y-1">
                    <p><strong>Retention:</strong> {row.retention}</p>
                    <p className="text-[#007F78]">{row.publicExposure}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <NakshiKanthaDivider label="Your Rights & Data Deletion" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl border border-[#DCE8E2] bg-[#F4F9F6] space-y-2">
            <Lock className="w-5 h-5 text-[#007F78]" />
            <h2 className="editorial-headline text-xl font-bold text-[#153B3A]">Zero Payment Card Storage</h2>
            <p className="text-xs text-[#536765] leading-relaxed">
              AURA never collects, transmits, or stores raw debit/credit card numbers, PINs, or CVV codes.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-[#DCE8E2] bg-[#F4F9F6] space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#007F78]" />
            <h2 className="editorial-headline text-xl font-bold text-[#153B3A]">Photo Consent Gate</h2>
            <p className="text-xs text-[#536765] leading-relaxed">
              Field photographs require recorded informed consent in Admin before publication; illustrative artwork is clearly labeled “Illustration”.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-[#DCE8E2] bg-[#F4F9F6] space-y-2">
            <Trash2 className="w-5 h-5 text-[#007F78]" />
            <h2 className="editorial-headline text-xl font-bold text-[#153B3A]">Request Deletion Anytime</h2>
            <p className="text-xs text-[#536765] leading-relaxed">
              Email <strong className="text-[#153B3A]">{legal?.verificationEmail || 'contact@aurafoundation.org.bd'}</strong> or submit via{' '}
              <button type="button" onClick={() => navigate('/contact')} className="text-[#007F78] underline cursor-pointer">
                Contact Desk
              </button>{' '}
              with your reference code to request record access or deletion (completed within 14 calendar days).
            </p>
          </div>
        </div>

        <div className="p-5 rounded-lg border border-[#DCE8E2] flex items-center gap-3 text-xs text-[#536765]">
          <Mail className="w-4 h-4 text-[#007F78] shrink-0" />
          <span>
            Data Protection Focal Desk: {legal?.verificationEmail || 'contact@aurafoundation.org.bd'} · {legal?.registeredOffice}
          </span>
        </div>
      </section>
    </div>
  );
}
