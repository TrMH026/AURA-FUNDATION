import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeZakatAllocation, formatCurrencyBdt } from '../shared/auraLogic';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

export function ZakatPage() {
  const { bootstrap, lang, navigate } = useApp();
  const projects = bootstrap?.projects || [];

  const [cashSavings, setCashSavings] = useState<string>('150000');
  const [goldSilver, setGoldSilver] = useState<string>('50000');
  const [investments, setInvestments] = useState<string>('0');
  const [shortTermDebts, setShortTermDebts] = useState<string>('0');
  const [nisabThresholdBdt, setNisabThresholdBdt] = useState<string>('115000');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const netZakatableWealth = useMemo(() => {
    const assets =
      (Number(cashSavings) || 0) + (Number(goldSilver) || 0) + (Number(investments) || 0);
    return Math.max(0, Math.round(assets - (Number(shortTermDebts) || 0)));
  }, [cashSavings, goldSilver, investments, shortTermDebts]);

  const nisabMet = netZakatableWealth >= Math.max(0, Number(nisabThresholdBdt) || 0);
  const zakatPayableBdt = nisabMet ? Math.round(netZakatableWealth * 0.025) : 0;

  const allocationLines = useMemo(
    () => computeZakatAllocation(zakatPayableBdt, projects),
    [zakatPayableBdt, projects],
  );

  const primaryProjectId = selectedProjectId || allocationLines[0]?.projectId || projects[0]?.projectId || '';

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn' ? '১০০% প্রকল্প-ভিত্তিক যাকাত বণ্টন' : '100% Project-Linked Zakat Stewardship'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'যাকাত হিসাব ও স্বচ্ছ প্রকল্প বরাদ্দ' : 'Zakat Calculator & Transparent Allocation'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            {lang === 'bn'
              ? 'আপনার বার্ষিক যাকাত (২.৫%) হিসাব করুন এবং সরাসরি অরা ফাউন্ডেশনের যাকাত-যোগ্য শিক্ষা, স্বাস্থ্য ও জীবিকায়ন প্রকল্পে বরাদ্দ করুন।'
              : 'Calculate your annual 2.5% Zakat obligation and direct 100% of your Zakat designation toward verified, Zakat-eligible community projects with itemized ledger tracking.'}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6 space-y-6">
          <div className="border border-[#DCE8E2] rounded-xl p-6 space-y-5 bg-white">
            <div className="flex items-center gap-2 text-[#007F78] font-semibold text-sm">
              <Calculator className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সম্পদ ও দায় হিসাব (টাকায়)' : 'Zakatable Assets & Liabilities (BDT)'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="zakat-cash" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  {lang === 'bn' ? 'নগদ অর্থ ও ব্যাংক সঞ্চয়' : 'Cash & Bank Savings (BDT)'}
                </label>
                <input
                  id="zakat-cash"
                  type="number"
                  min={0}
                  value={cashSavings}
                  onChange={(e) => setCashSavings(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="zakat-gold" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  {lang === 'bn' ? 'স্বর্ণ ও রৌপ্যের বাজারমূল্য' : 'Gold & Silver Value (BDT)'}
                </label>
                <input
                  id="zakat-gold"
                  type="number"
                  min={0}
                  value={goldSilver}
                  onChange={(e) => setGoldSilver(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="zakat-inv" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  {lang === 'bn' ? 'শেয়ার, ব্যবসায়িক পণ্য ও পাওনা' : 'Investments & Trade Stock (BDT)'}
                </label>
                <input
                  id="zakat-inv"
                  type="number"
                  min={0}
                  value={investments}
                  onChange={(e) => setInvestments(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DCE8E2] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="zakat-debt" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  {lang === 'bn' ? 'স্বল্পমেয়াদি ঋণ ও দায় (বাদ)' : 'Short-Term Debts Due (Subtract)'}
                </label>
                <input
                  id="zakat-debt"
                  type="number"
                  min={0}
                  value={shortTermDebts}
                  onChange={(e) => setShortTermDebts(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DCE8E2] rounded-md"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#DCE8E2]">
              <label htmlFor="zakat-nisab" className="block text-xs font-semibold text-[#153B3A] mb-1">
                {lang === 'bn' ? 'নিসাব সীমা (বর্তমান রৌপ্য/স্বর্ণ মানদণ্ড অনুযায়ী সমন্বয়যোগ্য)' : 'Reference Nisab Threshold (BDT — adjustable to current silver/gold rate)'}
              </label>
              <input
                id="zakat-nisab"
                type="number"
                min={0}
                value={nisabThresholdBdt}
                onChange={(e) => setNisabThresholdBdt(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DCE8E2] rounded-md"
              />
            </div>

            <div className="p-4 rounded-lg bg-[#F4F9F6] border border-[#DCE8E2] space-y-2">
              <div className="flex justify-between text-xs text-[#536765] tabular-nums">
                <span>{lang === 'bn' ? 'নিট যাকাতযোগ্য সম্পদ' : 'Net Zakatable Wealth'}</span>
                <strong className="text-[#153B3A]">{formatCurrencyBdt(netZakatableWealth, lang)}</strong>
              </div>
              <div className="flex justify-between items-baseline text-sm tabular-nums">
                <span className="font-semibold text-[#153B3A]">
                  {lang === 'bn' ? 'প্রদেয় বার্ষিক যাকাত (২.৫%)' : 'Annual Zakat Payable (2.5%)'}
                </span>
                <strong className="editorial-headline text-2xl font-bold text-[#007F78]">
                  {formatCurrencyBdt(zakatPayableBdt, lang)}
                </strong>
              </div>
              {!nisabMet && (
                <p className="text-xs text-[#536765]">
                  {lang === 'bn'
                    ? 'আপনার নিট সম্পদ নির্ধারিত নিসাব সীমার নিচে হওয়ায় যাকাত ফরজ হয়নি; তবে আপনি সাধারণ সাদাকাহ হিসেবে সহায়তা করতে পারেন।'
                    : 'Net wealth is below the entered Nisab threshold; Zakat is not obligatory below Nisab.'}
                </p>
              )}
            </div>
          </div>

          <div className="p-5 rounded-lg border border-[#DCE8E2] bg-[#F4F9F6] text-xs text-[#536765] space-y-2 leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-[#153B3A]">
              <ShieldCheck className="w-4 h-4 text-[#007F78]" />
              <span>{lang === 'bn' ? 'যাকাত তহবিল নীতিমালা' : 'AURA Zakat Stewardship Safeguards'}</span>
            </div>
            <p>
              Every Zakat-designated contribution is flagged (`is_zakat = 1`) in our ledger and assigned exclusively to eligible direct beneficiary budget lines such as student stipends, learning workbooks, emergency food relief, and primary healthcare supplies.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="border border-[#DCE8E2] rounded-xl p-6 space-y-5 bg-white">
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
              {lang === 'bn' ? 'যাকাত-যোগ্য প্রকল্পে প্রস্তাবিত বণ্টন' : 'Proposed Distribution Across Eligible Projects'}
            </h2>
            <p className="text-xs text-[#536765]">
              {lang === 'bn'
                ? 'প্রকল্পের বর্তমান তহবিল চাহিদার অনুপাতে স্বয়ংক্রিয়ভাবে বণ্টন দেখানো হয়েছে, অথবা নিচে নির্দিষ্ট একটি প্রকল্প নির্বাচন করুন।'
                : 'Weighted automatically by each Zakat-eligible project’s verified funding gap, or pick one specific project below.'}
            </p>

            {allocationLines.length > 0 ? (
              <div className="space-y-3">
                {allocationLines.map((line) => (
                  <div
                    key={line.projectId}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      primaryProjectId === line.projectId
                        ? 'border-[#007F78] bg-[#F4F9F6]'
                        : 'border-[#DCE8E2] bg-white hover:border-[#007F78]'
                    }`}
                  >
                    <label className="flex items-start justify-between gap-3 cursor-pointer">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="zakatProject"
                          checked={primaryProjectId === line.projectId}
                          onChange={() => setSelectedProjectId(line.projectId)}
                          className="mt-1 accent-[#007F78]"
                        />
                        <div className="space-y-1">
                          <span className="text-xs font-mono text-[#007F78] font-semibold">
                            {line.projectId} · {line.district}
                          </span>
                          <p className="text-sm font-semibold text-[#153B3A]">
                            {lang === 'bn' ? line.titleBn : line.titleEn}
                          </p>
                          <p className="text-xs text-[#536765]">
                            Share {line.sharePercent}% · Funding gap: {formatCurrencyBdt(line.fundingGapBdt, lang)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#007F78] tabular-nums shrink-0">
                        {formatCurrencyBdt(line.allocatedBdt, lang)}
                      </span>
                    </label>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#F4F9F6] border border-[#DCE8E2] text-sm text-[#536765]">
                Enter Zakatable assets above the Nisab threshold to calculate project-linked Zakat allocations.
              </div>
            )}

            <NakshiKanthaDivider />

            <button
              type="button"
              disabled={zakatPayableBdt < 100 || !primaryProjectId}
              onClick={() =>
                navigate(`/donate?zakat=1&project=${encodeURIComponent(primaryProjectId)}&amount=${zakatPayableBdt}`)
              }
              className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] disabled:opacity-50 rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {lang === 'bn'
                  ? `যাকাত প্রদান করুন (${formatCurrencyBdt(zakatPayableBdt, lang)})`
                  : `Give Calculated Zakat (${formatCurrencyBdt(zakatPayableBdt, lang)})`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
