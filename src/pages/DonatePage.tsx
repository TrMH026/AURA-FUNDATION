import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Globe2, HeartHandshake, Printer, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';
import type { CurrencyCode, HonoureeOccasion } from '../shared/types';
import {
  computeMatchingPledgeProgress,
  computeUnitCostImpacts,
  convertToBdt,
  formatCurrencyBdt,
} from '../shared/auraLogic';
import { AuraLogo } from '../components/AuraLogo';
import { HonoureeCertificateModal } from '../components/HonoureeCertificateModal';
import { ScrollRevealProgress } from '../components/ScrollReveal';

interface ReceiptData {
  referenceCode: string;
  status: string;
  donationType: string;
  amount: number;
  currency: CurrencyCode;
  amountBdt: number;
  exchangeRateUsed?: number;
  allocationType: string;
  projectId: string | null;
  paymentMethod: string;
  donorDisplayName: string;
  isZakat?: boolean;
  occasion?: HonoureeOccasion;
  honoureeName?: string;
  honoureeMessage?: string;
  certificateCode?: string;
  matchedAmountBdt?: number;
  sandboxMode: boolean;
  createdAt?: string;
  verifiedAt: string | null;
}

const PRESETS_BDT = [500, 1500, 2500, 5000, 10000];
const PRESETS_USD = [10, 25, 50, 100, 250];
const PRESETS_GBP = [10, 20, 40, 80, 200];

export function DonatePage() {
  const { bootstrap, lang, search, navigate, refreshBootstrap } = useApp();
  const projects = bootstrap?.projects || [];
  const paymentMethods = bootstrap?.legal?.paymentMethods || [];
  const exchangeRates = bootstrap?.exchangeRates;
  const unitCosts = bootstrap?.unitCosts || [];
  const matchingPledges = bootstrap?.matchingPledges || [];
  const fundraisers = bootstrap?.fundraisers || [];

  const queryParams = useMemo(() => new URLSearchParams(search), [search]);
  const initialQueryProject = queryParams.get('project') || '';
  const initialQueryZakat = queryParams.get('zakat') === '1';
  const initialQueryAmount = queryParams.get('amount') || '';
  const initialQueryFundraiser = queryParams.get('fundraiser') || '';

  // Phase 6: Default to Monthly Sustainer ('recurring') with honest cancellation & gateway disclosure
  const [donationType, setDonationType] = useState<'one-time' | 'recurring'>('recurring');
  const [currency, setCurrency] = useState<CurrencyCode>('BDT');
  const [amount, setAmount] = useState<string>(initialQueryAmount || '2500');
  const [allocationType, setAllocationType] = useState<'project' | 'general'>(
    initialQueryProject || initialQueryZakat ? 'project' : 'general',
  );
  const [projectId, setProjectId] = useState<string>(initialQueryProject || projects[0]?.projectId || '');
  const [paymentMethod, setPaymentMethod] = useState<string>('sandbox-gateway');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [publicAcknowledgment, setPublicAcknowledgment] = useState<boolean>(false);
  const [donorName, setDonorName] = useState<string>('');
  const [donorEmail, setDonorEmail] = useState<string>('');
  const [donorPhone, setDonorPhone] = useState<string>('');
  const [isZakat, setIsZakat] = useState<boolean>(initialQueryZakat);
  const [fundraiserSlug, setFundraiserSlug] = useState<string>(initialQueryFundraiser);

  // Gift in Someone's Name fields (honoureeEmail never public)
  const [occasion, setOccasion] = useState<HonoureeOccasion>('none');
  const [honoureeName, setHonoureeName] = useState<string>('');
  const [honoureeEmail, setHonoureeEmail] = useState<string>('');
  const [honoureeMessage, setHonoureeMessage] = useState<string>('');

  const [simulateOutcome, setSimulateOutcome] = useState<'verified' | 'pending' | 'failed'>('verified');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);

  // Receipt Lookup state
  const [lookupRef, setLookupRef] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    const paramProject = queryParams.get('project') || '';
    const paramZakat = queryParams.get('zakat') === '1';
    const paramAmt = queryParams.get('amount') || '';
    const paramFundraiser = queryParams.get('fundraiser') || '';
    if (paramProject) {
      setAllocationType('project');
      setProjectId(paramProject);
    }
    if (paramZakat) setIsZakat(true);
    if (paramAmt && Number(paramAmt) > 0) setAmount(paramAmt);
    if (paramFundraiser) setFundraiserSlug(paramFundraiser);
  }, [queryParams]);

  useEffect(() => {
    if (!projectId && projects.length > 0) {
      setProjectId(projects[0].projectId);
    }
  }, [projects, projectId]);

  const linkedFundraiser = useMemo(
    () => fundraisers.find((f) => f.slug === fundraiserSlug) || null,
    [fundraisers, fundraiserSlug],
  );

  const presets = currency === 'BDT' ? PRESETS_BDT : currency === 'USD' ? PRESETS_USD : PRESETS_GBP;
  const amountBdt = useMemo(
    () => convertToBdt(Math.max(0, Number(amount) || 0), currency, exchangeRates),
    [amount, currency, exchangeRates],
  );

  // Truthful "What your gift does" — strictly 0 rows if selected project has no unit costs
  const unitImpacts = useMemo(
    () =>
      allocationType === 'project'
        ? computeUnitCostImpacts(amountBdt, unitCosts, projectId)
        : [],
    [allocationType, amountBdt, unitCosts, projectId],
  );

  // Truthful Signed Matching Pledge — strictly hidden if 0 signed active pledges
  const todayIso = new Date().toISOString().slice(0, 10);
  const activeMatchingPledge = useMemo(() => {
    const eligible = matchingPledges.filter(
      (p) =>
        computeMatchingPledgeProgress(p, todayIso).isActive &&
        (allocationType === 'project' ? p.projectId === projectId || p.projectId === null : p.projectId === null),
    );
    return eligible.find((p) => p.projectId === projectId) || eligible[0] || null;
  }, [matchingPledges, todayIso, allocationType, projectId]);

  const activeMatchingStats = activeMatchingPledge
    ? computeMatchingPledgeProgress(activeMatchingPledge, todayIso)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setReceipt(null);

    const idempotencyKey = `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    try {
      const res = await botCheckFetch('/api/donations/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donationType,
          currency,
          amount: Number(amount),
          allocationType,
          projectId: allocationType === 'project' ? projectId : null,
          paymentMethod,
          isAnonymous,
          publicAcknowledgment: !isAnonymous && publicAcknowledgment,
          donorName,
          donorEmail,
          donorPhone,
          isZakat,
          occasion,
          honoureeName: occasion !== 'none' ? honoureeName : '',
          honoureeEmail: occasion !== 'none' ? honoureeEmail : '',
          honoureeMessage: occasion !== 'none' ? honoureeMessage : '',
          fundraiserSlug: fundraiserSlug || null,
          idempotencyKey,
          simulateOutcome,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not process donation.');
      }
      setReceipt(json.receipt);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      await refreshBootstrap();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment confirmation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    if (!lookupRef.trim()) return;
    try {
      const res = await fetch(`/api/public/donations/receipt/${encodeURIComponent(lookupRef.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Receipt not found.');
      setReceipt(json.receipt);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Receipt lookup failed.');
    }
  };

  const receiptProjectTitle =
    receipt?.projectId
      ? projects.find((p) => p.projectId === receipt.projectId)?.titleEn || receipt.projectId
      : undefined;

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
            Direct Donation &amp; Ledger Reconciliation Platform
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'স্বচ্ছ ও জবাবদিহিমূলক অনুদান' : 'Become a Sustainer or Support Direct Action'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            Every contribution is confirmed server-side, assigned a unique verifiable receipt reference, and reconciled directly with AURA Foundation’s public Financial Transparency Ledger. Raw payment card numbers or CVV data are never stored.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left 7 Cols: Donation Form or Official Verified Receipt */}
        <div className="lg:col-span-7 space-y-8">
          {receipt ? (
            <div className="border border-[#007F78] rounded-lg p-6 sm:p-8 bg-white space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#DCE8E2]">
                <div className="space-y-2">
                  <AuraLogo variant="horizontal" />
                  <p className="text-xs text-[#536765]">
                    Action for Unity, Rights &amp; Advancement Foundation · Official Donation Receipt
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 no-print">
                  {receipt.honoureeName && (
                    <button
                      type="button"
                      onClick={() => setShowCertificate(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#007F78] text-white hover:bg-[#006660] rounded-md cursor-pointer"
                    >
                      <Award className="w-4 h-4" aria-hidden="true" />
                      <span>View / Print Gift Certificate</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    <span>Print / Save Receipt</span>
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2
                  className={`w-6 h-6 shrink-0 mt-0.5 ${
                    receipt.status === 'verified' ? 'text-[#42B86B]' : 'text-[#536765]'
                  }`}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                    {receipt.status === 'verified'
                      ? 'Server-Side Payment Confirmed'
                      : receipt.status === 'pending'
                        ? 'Donation Recorded — Verification Pending'
                        : 'Sandbox Payment Failed'}
                  </h2>
                  <p className="text-xs text-[#536765]">
                    {receipt.sandboxMode
                      ? 'Processed in Sandbox Verification Mode (No live bank charge occurred).'
                      : 'Verified via authorized payment gateway.'}
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-[#DCE8E2] border-y border-[#DCE8E2] text-sm tabular-nums">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Unique Donation Reference</dt>
                  <dd className="font-mono font-semibold text-[#007F78]">{receipt.referenceCode}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Verification Status</dt>
                  <dd className="font-semibold text-[#153B3A] uppercase">{receipt.status}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Frequency &amp; Designation</dt>
                  <dd className="text-[#153B3A]">
                    {receipt.donationType === 'recurring' ? 'Monthly Sustainer' : 'One-Time'}
                    {receipt.isZakat ? ' · Zakat Designated' : ''}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Donor Name</dt>
                  <dd className="text-[#153B3A]">{receipt.donorDisplayName}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Amount</dt>
                  <dd className="font-semibold text-[#153B3A]">
                    {receipt.currency} {receipt.amount.toLocaleString()} ({formatCurrencyBdt(receipt.amountBdt, lang)})
                  </dd>
                </div>
                {(receipt.matchedAmountBdt ?? 0) > 0 && (
                  <div className="py-2.5 flex justify-between bg-[#F4F9F6] px-2 -mx-2 rounded">
                    <dt className="text-[#007F78] font-medium">Signed Matching Gift Applied</dt>
                    <dd className="font-semibold text-[#007F78]">
                      +{formatCurrencyBdt(receipt.matchedAmountBdt ?? 0, lang)}
                    </dd>
                  </div>
                )}
                {receipt.honoureeName && (
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-[#536765]">Dedicated In Honour Of</dt>
                    <dd className="font-medium text-[#153B3A]">{receipt.honoureeName}</dd>
                  </div>
                )}
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Fund Allocation</dt>
                  <dd className="text-[#153B3A]">
                    {receipt.allocationType === 'project'
                      ? `Restricted Project (${receipt.projectId})`
                      : 'General Foundation Fund'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Payment Channel</dt>
                  <dd className="text-[#153B3A]">{receipt.paymentMethod}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#536765]">Timestamp</dt>
                  <dd className="font-mono text-xs text-[#536765]">
                    {receipt.verifiedAt || receipt.createdAt}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-[#536765] leading-relaxed">
                Manage or cancel your monthly sustainer commitment anytime on{' '}
                <button
                  type="button"
                  onClick={() => navigate('/my-gift')}
                  className="text-[#007F78] font-semibold underline cursor-pointer"
                >
                  My Gift &amp; Receipt Portal
                </button>{' '}
                using your Reference Code and email address.
              </p>

              <div className="flex flex-wrap gap-3 no-print">
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
                >
                  Make Another Contribution
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/my-gift')}
                  className="px-4 py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer"
                >
                  Go to My Gift Portal
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="border border-[#DCE8E2] rounded-lg p-6 sm:p-8 space-y-6 bg-white"
            >
              {/* Signed Matching Gift Banner (shown ONLY if a real active signed pledge exists) */}
              {activeMatchingPledge && activeMatchingStats && (
                <div className="p-4 rounded-lg bg-[#F4F9F6] border-2 border-[#42B86B] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#007F78] uppercase">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Signed Matching Pledge Active</span>
                    </span>
                    <span className="text-xs font-mono text-[#536765]">
                      Agreement {activeMatchingPledge.signedAgreementRef} · Ends {activeMatchingPledge.endDate}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#153B3A]">
                    {lang === 'bn' ? activeMatchingPledge.pledgeTitleBn : activeMatchingPledge.pledgeTitleEn}
                  </p>
                  <p className="text-xs text-[#536765]">
                    Sponsor: {activeMatchingPledge.sponsorName} · Remaining Match Pool: ৳{activeMatchingStats.remainingMatchBdt.toLocaleString()}
                  </p>
                  <ScrollRevealProgress
                    percent={activeMatchingStats.progressPercent}
                    barClassName="bg-[#007F78]"
                    trackClassName="bg-white border border-[#DCE8E2]"
                    ariaLabel="Matching pledge progress"
                  />
                  <div className="flex justify-between text-xs font-mono text-[#153B3A]">
                    <span>Matched: ৳{activeMatchingStats.matchedSoFarBdt.toLocaleString()}</span>
                    <span>Signed Cap: ৳{activeMatchingStats.capBdt.toLocaleString()}</span>
                  </div>
                </div>
              )}

              {linkedFundraiser && (
                <div className="p-4 rounded-md bg-[#F4F9F6] border border-[#007F78] text-xs space-y-1">
                  <p className="font-mono uppercase text-[#007F78]">Supporting Personal Fundraiser</p>
                  <p className="font-semibold text-[#153B3A]">
                    {lang === 'bn' ? linkedFundraiser.titleBn : linkedFundraiser.titleEn} (by {linkedFundraiser.organizerName})
                  </p>
                </div>
              )}

              <div className="p-4 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md text-xs text-[#153B3A] leading-relaxed space-y-1">
                <p>
                  <strong>Current Payment Configuration:</strong> Live Bangladesh and international payment gateways await formal merchant provider approval. The <strong>Sandbox Verification Gateway</strong> is active now to verify end-to-end receipt issuance and ledger reconciliation without live card charges.
                </p>
                {currency !== 'BDT' && (
                  <p className="text-[#007F78] font-medium pt-1">
                    Expatriate Support: “Send support home, transparently.” Admin reference rate ({exchangeRates?.rateDate || 'current'}): 1 USD = ৳{exchangeRates?.usdToBdt ?? 120} · 1 GBP = ৳{exchangeRates?.gbpToBdt ?? 152}.{' '}
                    {exchangeRates?.internationalGatewayEnabled
                      ? 'International card gateway active.'
                      : 'International card gateway awaits provider activation; Sandbox verification active.'}
                  </p>
                )}
              </div>

              {/* Frequency (Monthly Sustainer Default) & Currency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-semibold text-[#153B3A] mb-1.5">
                    Donation Frequency
                  </span>
                  <div className="flex gap-1.5 p-1 bg-[#F4F9F6] rounded-md border border-[#DCE8E2]">
                    {(['recurring', 'one-time'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setDonationType(t)}
                        className={`flex-1 py-2 text-xs font-semibold rounded cursor-pointer ${
                          donationType === t
                            ? 'bg-white text-[#153B3A] shadow-xs'
                            : 'text-[#536765]'
                        }`}
                      >
                        {t === 'recurring' ? 'Become a Sustainer (Monthly)' : 'One-Time Gift'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#153B3A] mb-1.5 flex items-center gap-1.5">
                    <Globe2 className="w-3.5 h-3.5 text-[#007F78]" />
                    <span>Currency (Local &amp; Expatriate)</span>
                  </span>
                  <div className="flex gap-1.5 p-1 bg-[#F4F9F6] rounded-md border border-[#DCE8E2]">
                    {(['BDT', 'USD', 'GBP'] as const).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => {
                          setCurrency(cur);
                          setAmount(cur === 'BDT' ? '2500' : cur === 'USD' ? '25' : '20');
                        }}
                        className={`flex-1 py-2 text-xs font-semibold rounded cursor-pointer ${
                          currency === cur ? 'bg-white text-[#153B3A] shadow-xs' : 'text-[#536765]'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {donationType === 'recurring' && (
                <div className="p-3.5 rounded-md bg-[#F4F9F6] border border-[#DCE8E2] text-xs text-[#536765] space-y-1">
                  <div className="font-semibold text-[#153B3A] flex items-center gap-1.5">
                    <HeartHandshake className="w-4 h-4 text-[#007F78]" />
                    <span>Monthly Sustainer Commitment &amp; Easy Cancellation</span>
                  </div>
                  <p>
                    Monthly sustainers provide predictable multi-month support for community field classrooms and clinics.{' '}
                    {exchangeRates?.recurringGatewayEnabled
                      ? 'Automated monthly billing is active and can be cancelled anytime in one click at /my-gift.'
                      : 'Automated monthly card billing activates only once a real recurring gateway supports it; you can log your commitment now and cancel anytime in one click on My Gift.'}
                  </p>
                </div>
              )}

              {/* Amount Presets & Custom */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="donation-amount" className="block text-xs font-semibold text-[#153B3A]">
                    Donation Amount ({currency}) *
                  </label>
                  {currency !== 'BDT' && (
                    <span className="text-xs font-mono text-[#007F78] tabular-nums">
                      ≈ {formatCurrencyBdt(amountBdt, lang)} (Rate {exchangeRates?.rateDate || 'ref'})
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {presets.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(String(val))}
                      className={`py-2 text-xs font-mono font-semibold rounded-md border cursor-pointer tabular-nums ${
                        Number(amount) === val
                          ? 'bg-[#007F78] text-white border-[#007F78]'
                          : 'bg-white text-[#153B3A] border-[#DCE8E2] hover:border-[#007F78]'
                      }`}
                    >
                      {currency === 'BDT' ? `৳${val.toLocaleString()}` : currency === 'USD' ? `$${val}` : `£${val}`}
                    </button>
                  ))}
                </div>
                <input
                  id="donation-amount"
                  type="number"
                  min={currency === 'BDT' ? 100 : 2}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#DCE8E2] rounded-md"
                  placeholder="Enter custom amount"
                />
              </div>

              {/* Phase 6: "What Your Gift Does" — Strictly hidden if 0 real budget unit costs exist for selected project */}
              {unitImpacts.length > 0 && (
                <div className="p-4 rounded-lg border border-[#007F78]/40 bg-[#F4F9F6] space-y-2.5">
                  <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#007F78]">
                    What Your Gift Does (Verified Project Budget Lines)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {unitImpacts.map((row) => (
                      <div key={row.unitCost.id} className="bg-white border border-[#DCE8E2] rounded p-3 space-y-1 text-xs">
                        <div className="font-mono font-semibold text-[#153B3A]">
                          ৳{row.unitCost.unitAmountBdt.toLocaleString()} = {lang === 'bn' ? row.unitCost.outcomeBn : row.unitCost.outcomeEn}
                        </div>
                        <p className="text-[#007F78] font-medium">
                          {row.units >= 1
                            ? `At ৳${amountBdt.toLocaleString()}: funds ${row.units}× full unit(s)`
                            : `Covers ${row.coveragePercent}% of 1 unit (${row.unitCost.budgetLineLabel})`}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Restricted vs General Fund + Zakat Designation */}
              <div className="space-y-3">
                <span className="block text-xs font-semibold text-[#153B3A]">
                  Fund Allocation Designation *
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAllocationType('project')}
                    className={`p-3.5 text-left rounded-md border cursor-pointer ${
                      allocationType === 'project'
                        ? 'border-[#007F78] bg-[#F4F9F6]'
                        : 'border-[#DCE8E2] bg-white'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#153B3A]">Specific Project (Restricted)</div>
                    <p className="text-xs text-[#536765] mt-1">
                      Ring-fenced to one verified Project ID and tracked on its public ledger.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllocationType('general')}
                    className={`p-3.5 text-left rounded-md border cursor-pointer ${
                      allocationType === 'general'
                        ? 'border-[#007F78] bg-[#F4F9F6]'
                        : 'border-[#DCE8E2] bg-white'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#153B3A]">General Foundation Fund</div>
                    <p className="text-xs text-[#536765] mt-1">
                      Supports priority programs, monitoring, safeguarding, and institutional operations.
                    </p>
                  </button>
                </div>

                {allocationType === 'project' && (
                  <div>
                    <label htmlFor="target-project" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Select Verified Project *
                    </label>
                    <select
                      id="target-project"
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-[#DCE8E2] rounded-md bg-white text-[#153B3A]"
                    >
                      {projects.map((p) => (
                        <option key={p.projectId} value={p.projectId}>
                          {p.projectId} — {p.titleEn}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-[#153B3A] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={isZakat}
                    onChange={(e) => setIsZakat(e.target.checked)}
                    className="accent-[#007F78]"
                  />
                  <span>
                    Designate as <strong>Zakat</strong> (100% directed toward eligible direct beneficiary project lines;{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/zakat')}
                      className="text-[#007F78] underline cursor-pointer"
                    >
                      Calculate Zakat
                    </button>
                    )
                  </span>
                </label>
              </div>

              {/* Phase 6: Gift in Someone's Name */}
              <div className="p-4 rounded-lg border border-[#DCE8E2] bg-[#F4F9F6]/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="gift-occasion" className="text-xs font-semibold text-[#153B3A] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#007F78]" />
                    <span>Gift in Someone’s Name (Optional Certificate)</span>
                  </label>
                  <select
                    id="gift-occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value as HonoureeOccasion)}
                    className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded bg-white text-[#153B3A]"
                  >
                    <option value="none">No Dedication</option>
                    <option value="eid">Eid Mubarak</option>
                    <option value="pohela-boishakh">Pohela Boishakh</option>
                    <option value="birthday">Birthday</option>
                    <option value="in-honour">In Honour Of</option>
                    <option value="in-memory">In Loving Memory</option>
                  </select>
                </div>

                {occasion !== 'none' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label htmlFor="honouree-name" className="block text-xs font-medium text-[#153B3A] mb-1">
                        Honouree Full Name *
                      </label>
                      <input
                        id="honouree-name"
                        type="text"
                        required
                        value={honoureeName}
                        onChange={(e) => setHonoureeName(e.target.value)}
                        placeholder="e.g. Ayesha Begum"
                        className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="honouree-email" className="block text-xs font-medium text-[#153B3A] mb-1">
                        Honouree Email (Optional · Never Public)
                      </label>
                      <input
                        id="honouree-email"
                        type="email"
                        value={honoureeEmail}
                        onChange={(e) => setHonoureeEmail(e.target.value)}
                        placeholder="Optional private email"
                        className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="honouree-message" className="block text-xs font-medium text-[#153B3A] mb-1">
                        Certificate Message (Optional)
                      </label>
                      <input
                        id="honouree-message"
                        type="text"
                        value={honoureeMessage}
                        onChange={(e) => setHonoureeMessage(e.target.value)}
                        placeholder="Warm wishes on this occasion..."
                        className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Method Config */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#153B3A]">
                  Configured Payment Methods
                </span>
                <div className="space-y-2">
                  {paymentMethods.map((m) => (
                    <label
                      key={m.id}
                      className={`flex items-start gap-3 p-3.5 border rounded-md ${
                        m.enabled
                          ? 'border-[#007F78] bg-[#F4F9F6] cursor-pointer'
                          : 'border-[#DCE8E2] bg-white/60 opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={m.id}
                        disabled={!m.enabled}
                        checked={paymentMethod === m.id}
                        onChange={() => setPaymentMethod(m.id)}
                        className="mt-1 accent-[#007F78]"
                      />
                      <div className="text-xs space-y-0.5">
                        <div className="font-semibold text-[#153B3A]">
                          {m.label} · <span className="text-[#007F78]">{m.status}</span>
                        </div>
                        <p className="text-[#536765]">{m.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Donor Details & Privacy Controls */}
              <div className="space-y-4 pt-2 border-t border-[#DCE8E2]">
                <div className="flex flex-wrap gap-5 text-xs text-[#153B3A]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="accent-[#007F78]"
                    />
                    <span>Donate anonymously</span>
                  </label>
                  {!isAnonymous && (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={publicAcknowledgment}
                        onChange={(e) => setPublicAcknowledgment(e.target.checked)}
                        className="accent-[#007F78]"
                      />
                      <span>Allow my name on public donor acknowledgment</span>
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {!isAnonymous && (
                    <div>
                      <label htmlFor="donor-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                        Full Name *
                      </label>
                      <input
                        id="donor-name"
                        type="text"
                        required
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="donor-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Email Address (For Official Receipt) *
                    </label>
                    <input
                      id="donor-email"
                      type="email"
                      required
                      value={donorEmail}
                      onChange={(e) => setDonorEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                </div>

                {/* Sandbox Test Outcome Selector */}
                <div className="p-3 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
                  <label htmlFor="sandbox-outcome" className="font-medium text-[#153B3A]">
                    Sandbox Confirmation Test State:
                  </label>
                  <select
                    id="sandbox-outcome"
                    value={simulateOutcome}
                    onChange={(e) =>
                      setSimulateOutcome(e.target.value as 'verified' | 'pending' | 'failed')
                    }
                    className="px-2.5 py-1.5 border border-[#DCE8E2] rounded bg-white text-[#153B3A]"
                  >
                    <option value="verified">Server Confirmed (Success)</option>
                    <option value="pending">Pending Verification</option>
                    <option value="failed">Declined / Failed</option>
                  </select>
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {submitting
                  ? 'Confirming with Server...'
                  : donationType === 'recurring'
                    ? 'Confirm Monthly Sustainer Gift (Sandbox)'
                    : 'Complete Verified Sandbox Donation'}
              </button>
            </form>
          )}
        </div>

        {/* Right 5 Cols: Receipt Verifier, My Gift Portal CTA & Accountability */}
        <aside className="lg:col-span-5 space-y-6 no-print">
          <form
            onSubmit={handleLookupReceipt}
            className="border border-[#DCE8E2] rounded-lg p-6 bg-[#F4F9F6] space-y-3"
          >
            <h2 className="font-serif text-xl text-[#153B3A]">Verify an Existing Receipt</h2>
            <p className="text-xs text-[#536765]">
              Enter a donation reference code (e.g. AURA-DON-2026-...) to verify server confirmation without exposing personal contact data.
            </p>
            <div className="flex gap-2">
              <label htmlFor="receipt-lookup" className="sr-only">
                Donation Reference Code
              </label>
              <input
                id="receipt-lookup"
                type="text"
                value={lookupRef}
                onChange={(e) => setLookupRef(e.target.value)}
                placeholder="AURA-DON-2026-XXXXXX"
                className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-[#DCE8E2] rounded-md"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Verify</span>
              </button>
            </div>
            {lookupError && <p className="text-xs text-red-700">{lookupError}</p>}
            <div className="pt-2 border-t border-[#DCE8E2]">
              <button
                type="button"
                onClick={() => navigate('/my-gift')}
                className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
              >
                Need to cancel a monthly pledge or print a Gift Certificate? Visit My Gift →
              </button>
            </div>
          </form>

          <div className="border border-[#DCE8E2] rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#007F78] uppercase">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Donor Accountability Charter</span>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#536765] leading-relaxed">
              <li>· Zero raw payment card numbers or CVV data are ever stored on AURA servers.</li>
              <li>· Duplicate submissions are prevented via unique server-checked idempotency keys.</li>
              <li>· Verified donations reconcile automatically into project &amp; campaign ledgers.</li>
              <li>· Monthly sustainers can cancel anytime in one click via the My Gift portal.</li>
              <li>· Expatriate USD/GBP conversions display admin-set reference rates and dates transparently.</li>
              <li>· AURA Foundation does not claim tax-exemption status until official NBR approvals are published.</li>
            </ul>
          </div>
        </aside>
      </section>

      {showCertificate && receipt && (
        <HonoureeCertificateModal
          data={{
            referenceCode: receipt.referenceCode,
            certificateCode: receipt.certificateCode,
            donorDisplayName: receipt.donorDisplayName,
            occasion: receipt.occasion,
            honoureeName: receipt.honoureeName,
            honoureeMessage: receipt.honoureeMessage,
            amount: receipt.amount,
            currency: receipt.currency,
            amountBdt: receipt.amountBdt,
            projectTitle: receiptProjectTitle,
            createdAt: receipt.verifiedAt || receipt.createdAt || new Date().toISOString(),
          }}
          lang={lang}
          onClose={() => setShowCertificate(false)}
        />
      )}
    </div>
  );
}
