import React, { useState } from 'react';
import { Award, Ban, CheckCircle2, Printer, Search, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';
import type { CurrencyCode, HonoureeOccasion } from '../shared/types';
import { formatCurrencyBdt } from '../shared/auraLogic';
import { HonoureeCertificateModal } from '../components/HonoureeCertificateModal';

interface MyGiftRecord {
  referenceCode: string;
  donationType: 'one-time' | 'recurring';
  amount: number;
  currency: CurrencyCode;
  amountBdt: number;
  allocationType: 'project' | 'general';
  projectId: string | null;
  paymentMethod: string;
  status: string;
  donorDisplayName: string;
  isZakat?: boolean;
  occasion?: HonoureeOccasion;
  honoureeName?: string;
  honoureeMessage?: string;
  certificateCode?: string;
  recurringCancelledAt?: string | null;
  matchedAmountBdt?: number;
  sandboxMode: boolean;
  createdAt: string;
  verifiedAt: string | null;
}

export function MyGiftPage() {
  const { bootstrap, lang, navigate } = useApp();
  const projects = bootstrap?.projects || [];

  const [referenceCode, setReferenceCode] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gift, setGift] = useState<MyGiftRecord | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setCancelMessage(null);
    try {
      const res = await botCheckFetch('/api/my-gift/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceCode: referenceCode.trim(), donorEmail: donorEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not locate gift record.');
      setGift(data.gift);
    } catch (err) {
      setGift(null);
      setError(err instanceof Error ? err.message : 'Gift lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSustainer = async () => {
    if (!gift) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await botCheckFetch('/api/my-gift/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceCode: gift.referenceCode, donorEmail: donorEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not cancel monthly sustainer.');
      setGift((prev) => (prev ? { ...prev, recurringCancelledAt: data.recurringCancelledAt } : prev));
      setCancelMessage('Your monthly sustainer commitment has been cancelled immediately with zero penalty.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed.');
    } finally {
      setCancelling(false);
    }
  };

  const projectTitle = gift?.projectId
    ? projects.find((p) => p.projectId === gift.projectId)?.titleEn || gift.projectId
    : undefined;

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn' ? 'দাতা স্ব-সেবা পোর্টাল' : 'Donor Self-Service & Stewardship Portal'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'আমার অনুদান, রসিদ ও মাসিক সহায়তা ব্যবস্থাপনা' : 'My Gift, Official Receipts & Sustainer Control'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            Verify any donation receipt privately using your Reference Code and email address, print your official receipt or honouree gift certificate, or cancel a monthly sustainer commitment in one click.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <form
          onSubmit={handleLookup}
          className="border border-[#DCE8E2] rounded-xl p-6 sm:p-8 bg-[#F4F9F6] space-y-5 no-print"
        >
          <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
            {lang === 'bn' ? 'আপনার অনুদান খুঁজুন' : 'Look Up Your Donation Record'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="mygift-ref" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Donation Reference Code *
              </label>
              <input
                id="mygift-ref"
                type="text"
                required
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="AURA-DON-2026-XXXXXX"
                className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-[#DCE8E2] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="mygift-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Donor Email Address *
              </label>
              <input
                id="mygift-email"
                type="email"
                required
                value={donorEmail}
                onChange={(e) => setDonorEmail(e.target.value)}
                placeholder="donor@example.org"
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE8E2] rounded-md"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 text-white rounded-md cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Looking up record...' : 'Retrieve My Gift'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/donate')}
              className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
            >
              Make a new gift or Become a Sustainer →
            </button>
          </div>
        </form>

        {gift && (
          <div className="border-2 border-[#007F78] rounded-xl p-6 sm:p-8 bg-white space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DCE8E2]">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-[#42B86B]" />
                <div>
                  <p className="text-xs font-mono text-[#007F78]">{gift.referenceCode}</p>
                  <h3 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                    Verified Donation Record
                  </h3>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 no-print">
                {gift.honoureeName && (
                  <button
                    type="button"
                    onClick={() => setShowCertificate(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#007F78] text-white rounded cursor-pointer"
                  >
                    <Award className="w-4 h-4" />
                    <span>Print Gift Certificate</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#DCE8E2] hover:border-[#007F78] text-[#153B3A] rounded cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt</span>
                </button>
              </div>
            </div>

            <dl className="divide-y divide-[#DCE8E2] text-sm tabular-nums">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Status</dt>
                <dd className="font-semibold uppercase text-[#153B3A]">{gift.status}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Donor Name</dt>
                <dd className="text-[#153B3A]">{gift.donorDisplayName}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Frequency &amp; Designation</dt>
                <dd className="text-[#153B3A]">
                  {gift.donationType === 'recurring' ? 'Monthly Sustainer' : 'One-Time Gift'}
                  {gift.isZakat ? ' · Zakat' : ''}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Amount</dt>
                <dd className="font-semibold text-[#153B3A]">
                  {gift.currency} {gift.amount.toLocaleString()} ({formatCurrencyBdt(gift.amountBdt, lang)})
                </dd>
              </div>
              {(gift.matchedAmountBdt ?? 0) > 0 && (
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#007F78]">Matched Contribution</dt>
                  <dd className="font-semibold text-[#007F78]">
                    +{formatCurrencyBdt(gift.matchedAmountBdt ?? 0, lang)}
                  </dd>
                </div>
              )}
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Fund Allocation</dt>
                <dd className="text-[#153B3A]">
                  {gift.allocationType === 'project' ? `${gift.projectId} (${projectTitle})` : 'General Foundation Fund'}
                </dd>
              </div>
              {gift.honoureeName && (
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Dedicated In Honour Of</dt>
                  <dd className="text-[#153B3A] font-medium">{gift.honoureeName}</dd>
                </div>
              )}
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Logged Date</dt>
                <dd className="font-mono text-xs text-[#536765]">{gift.verifiedAt || gift.createdAt}</dd>
              </div>
            </dl>

            {gift.donationType === 'recurring' && (
              <div className="p-4 rounded-lg bg-[#F4F9F6] border border-[#DCE8E2] space-y-3 no-print">
                {gift.recurringCancelledAt ? (
                  <p className="text-xs font-medium text-[#153B3A]">
                    Monthly Sustainer Status: <strong className="text-[#007F78]">Cancelled</strong> on{' '}
                    <span className="font-mono">{gift.recurringCancelledAt.slice(0, 10)}</span>. No further charges will occur.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#536765] space-y-0.5">
                      <p className="font-semibold text-[#153B3A]">Monthly Sustainer Pledge Active</p>
                      <p>You can pause or cancel this monthly commitment anytime with one click.</p>
                    </div>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={handleCancelSustainer}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-700 bg-white border border-red-300 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{cancelling ? 'Cancelling...' : 'Cancel Monthly Pledge'}</span>
                    </button>
                  </div>
                )}
                {cancelMessage && <p className="text-xs font-semibold text-[#007F78]">{cancelMessage}</p>}
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-[#536765]">
              <ShieldCheck className="w-4 h-4 text-[#007F78] shrink-0" />
              <span>Private donor contact details are visible only after matching your email and Reference Code.</span>
            </div>
          </div>
        )}
      </section>

      {showCertificate && gift && (
        <HonoureeCertificateModal
          data={{
            referenceCode: gift.referenceCode,
            certificateCode: gift.certificateCode,
            donorDisplayName: gift.donorDisplayName,
            occasion: gift.occasion,
            honoureeName: gift.honoureeName,
            honoureeMessage: gift.honoureeMessage,
            amount: gift.amount,
            currency: gift.currency,
            amountBdt: gift.amountBdt,
            projectTitle,
            createdAt: gift.verifiedAt || gift.createdAt,
          }}
          lang={lang}
          onClose={() => setShowCertificate(false)}
        />
      )}
    </div>
  );
}
