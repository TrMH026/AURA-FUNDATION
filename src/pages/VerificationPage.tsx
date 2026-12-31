import React, { useState } from 'react';
import { CheckCircle2, Download, FileCheck2, Search, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSafeUrl } from '../shared/auraLogic';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

function statusOrPending(value: string | undefined | null): string {
  const trimmed = (value || '').trim();
  if (!trimmed || trimmed.toLowerCase().includes('not yet') || trimmed.toLowerCase().includes('pending')) {
    return trimmed || 'Pending';
  }
  return trimmed;
}

interface AuthenticityResult {
  found: boolean;
  type: string;
  code: string;
  status: string;
  projectId: string;
  amountSummary: string;
  issuedAt: string;
  integrityHash: string;
}

export function VerificationPage() {
  const { bootstrap, lang, navigate } = useApp();
  const legal = bootstrap?.legal;
  const documents = bootstrap?.documents || [];

  const [lookupCode, setLookupCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<AuthenticityResult | null>(null);

  const handleCheckAuthenticity = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await fetch(`/api/public/verify-authenticity?code=${encodeURIComponent(lookupCode.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'No verified record matched that identifier.');
      setLookupResult(json as AuthenticityResult);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Verification check failed.');
    } finally {
      setChecking(false);
    }
  };

  const verifyDocs = documents.filter((d) =>
    ['Registration Documents', 'Audit Reports', 'Financial Reports'].includes(d.category),
  );

  const verificationRows = [
    {
      label: lang === 'bn' ? 'নিবন্ধিত পূর্ণ নাম' : 'Registered Legal Name',
      value: statusOrPending(legal?.fullRegisteredName),
      docCategory: 'Registration Documents',
    },
    {
      label: lang === 'bn' ? 'নিবন্ধন কর্তৃপক্ষ ও ধরন' : 'Registration Authority & Legal Form',
      value: legal ? `${legal.legalForm} · ${legal.registrationAuthority}` : 'Pending',
      docCategory: 'Registration Documents',
    },
    {
      label: lang === 'bn' ? 'নিবন্ধন নম্বর ও তারিখ' : 'Registration Number & Date',
      value: legal?.registrationNumber
        ? `${legal.registrationNumber}${legal.registrationDate ? ` (${legal.registrationDate})` : ''}`
        : 'Pending',
      docCategory: 'Registration Documents',
    },
    {
      label: lang === 'bn' ? 'এনজিও বিষয়ক ব্যুরো (NGOAB) অবস্থা' : 'NGO Affairs Bureau (NGOAB) Status',
      value: statusOrPending(legal?.ngoabStatus),
      docCategory: 'Registration Documents',
    },
    {
      label: lang === 'bn' ? 'জাতীয় রাজস্ব বোর্ড (NBR) / কর অবস্থা' : 'Tax & NBR Exemption Status',
      value: statusOrPending(legal?.taxExemptionStatus),
      docCategory: 'Financial Reports',
    },
    {
      label: lang === 'bn' ? 'বার্ষিক বাহ্যিক নিরীক্ষা (Audit)' : 'External Annual Audit Status',
      value: statusOrPending(legal?.auditStatus),
      docCategory: 'Audit Reports',
    },
  ];

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn' ? 'প্রাতিষ্ঠানিক যাচাই ও অনুমোদন' : 'Official Registration & Audits'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3 max-w-3xl">
            {lang === 'bn' ? 'আইনি নিবন্ধন, কর, এনজিওএবি ও অডিট যাচাই' : 'Verify AURA Foundation: Registration, Tax & Audits'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-2xl leading-relaxed">
            {lang === 'bn'
              ? 'দাতা, অংশীদার ও নাগরিকরা নিচে আমাদের নিবন্ধন ও অডিটের অবস্থা দেখতে পারবেন। যেকোনো প্রক্রিয়াধীন সনদ স্পষ্টভাবে "Pending" হিসেবে দেখানো হয়েছে।'
              : 'Donors, regulators, and community members can check our legal standing below. Any certificate, tax approval, or external audit still in progress is clearly marked as Pending.'}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="border border-[#DCE8E2] rounded-xl overflow-hidden bg-white">
          <div className="px-6 py-4 bg-[#F4F9F6] border-b border-[#DCE8E2] flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#153B3A]">
              <ShieldCheck className="w-4 h-4 text-[#007F78]" />
              <span>Statutory Registry Checklist</span>
            </div>
            <span className="text-xs font-mono text-[#536765]">
              Last verified: {legal?.lastUpdated || '2026-11-27'}
            </span>
          </div>

          <dl className="divide-y divide-[#DCE8E2]">
            {verificationRows.map((row) => {
              const matchingDoc = verifyDocs.find((d) => d.category === row.docCategory && d.fileUrl && isSafeUrl(d.fileUrl));
              return (
                <div
                  key={row.label}
                  className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-sm"
                >
                  <dt className="md:col-span-4 font-semibold text-[#153B3A]">{row.label}</dt>
                  <dd className="md:col-span-5 text-[#536765]">{row.value}</dd>
                  <dd className="md:col-span-3 md:text-right text-xs">
                    {matchingDoc && matchingDoc.fileUrl ? (
                      <a
                        href={matchingDoc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#F4F9F6] border border-[#DCE8E2] hover:border-[#007F78] text-[#007F78] font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF ({matchingDoc.publicationDate})</span>
                      </a>
                    ) : (
                      <span className="inline-flex px-2.5 py-1 rounded bg-[#F4F9F6] border border-[#DCE8E2] font-mono text-[#536765]">
                        PDF: Pending
                      </span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>

        <NakshiKanthaDivider label="Verify Receipt, Certificate or Document Authenticity" />

        <div className="border-2 border-[#007F78] rounded-xl p-6 sm:p-8 bg-[#F4F9F6] space-y-5">
          <div className="space-y-1">
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
              {lang === 'bn'
                ? 'অনুদান রসিদ, সনদপত্র বা নথির সত্যতা যাচাই'
                : 'Cryptographic Receipt, Certificate & Document Authenticity Checker'}
            </h2>
            <p className="text-xs sm:text-sm text-[#536765]">
              Enter a Donation Reference (<span className="font-mono">AURA-DON-...</span>), Certificate ID (<span className="font-mono">AURA-CERT-...</span>), Document ID, or SHA-256 fingerprint prefix to confirm authenticity without exposing private personal contact data.
            </p>
          </div>

          <form onSubmit={handleCheckAuthenticity} className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="verify-auth-code" className="sr-only">
              Receipt, Certificate, Document ID or SHA-256 prefix
            </label>
            <input
              id="verify-auth-code"
              type="text"
              required
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="e.g. AURA-DON-2026-XXXXXX, DOC-..., or SHA-256 prefix"
              className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-white border border-[#DCE8E2] rounded-md"
            />
            <button
              type="submit"
              disabled={checking}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{checking ? 'Checking...' : 'Verify Authenticity'}</span>
            </button>
          </form>

          {lookupError && (
            <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
              {lookupError}
            </div>
          )}

          {lookupResult && (
            <div className="bg-white border border-[#42B86B] rounded-lg p-5 space-y-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#007F78]">
                <CheckCircle2 className="w-5 h-5 text-[#42B86B]" aria-hidden="true" />
                <span>Verified {lookupResult.type}</span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <dt className="text-xs text-[#536765]">Identifier</dt>
                  <dd className="font-mono font-semibold text-[#153B3A]">{lookupResult.code}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#536765]">Status &amp; Date</dt>
                  <dd className="font-mono text-[#153B3A]">
                    {lookupResult.status} · {lookupResult.issuedAt}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#536765]">Record / Allocation</dt>
                  <dd className="text-[#153B3A]">
                    {lookupResult.amountSummary} ({lookupResult.projectId})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#536765]">SHA-256 Integrity Digest</dt>
                  <dd className="font-mono text-[#007F78] break-all">{lookupResult.integrityHash}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <NakshiKanthaDivider label="Published Verification & Financial Documents" />

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
              Downloadable Certificates, Audits &amp; Public Filings
            </h2>
            <button
              type="button"
              onClick={() => navigate('/partners')}
              className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
            >
              Need an Organization Profile or Grant Proposal? Visit Partner Portal →
            </button>
          </div>

          {verifyDocs.length === 0 ? (
            <div className="p-6 border border-[#DCE8E2] rounded-lg bg-[#F4F9F6] text-sm text-[#536765]">
              Statutory filings &amp; external audit PDFs: Pending upload via Admin Document Control.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {verifyDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="p-5 border border-[#DCE8E2] rounded-lg bg-white flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#007F78]">
                      <span>{doc.category}</span>
                      <span>Issued: {doc.publicationDate || 'Pending'}</span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#153B3A]">{doc.title}</h3>
                    <p className="text-xs text-[#536765]">{doc.summary}</p>
                    {doc.sha256 && (
                      <p className="text-[11px] font-mono text-[#536765] pt-1">
                        ID: {doc.id} · SHA-256: {doc.sha256}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#DCE8E2] text-xs">
                    <span className="font-mono text-[#536765]">
                      {doc.version} · {doc.fileSize}
                    </span>
                    {doc.fileUrl && isSafeUrl(doc.fileUrl) ? (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#007F78] hover:underline"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>Download PDF</span>
                      </a>
                    ) : (
                      <span className="font-mono text-[#536765]">PDF Pending</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-lg bg-[#F4F9F6] border border-[#DCE8E2] text-xs text-[#536765]">
          Verification Desk Email: <strong className="text-[#153B3A]">{legal?.verificationEmail || 'Pending'}</strong> · Office:{' '}
          <strong className="text-[#153B3A]">{legal?.registeredOffice || 'Pending'}</strong>
        </div>
      </section>
    </div>
  );
}
