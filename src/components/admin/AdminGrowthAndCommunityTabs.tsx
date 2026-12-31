import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type {
  ExchangeRatesConfig,
  FieldDiaryEntry,
  MatchingPledge,
  NewsletterIssue,
  NewsletterSubscriber,
  PersonalFundraiser,
  Project,
  ProjectUnitCost,
  UploadedFileItem,
  VolunteerHourEntry,
  WorkflowStatus,
} from '../../shared/types';
import { formatCurrencyBdt } from '../../shared/auraLogic';
import type { AdminFetchFn, UploadFileFn } from './AdminProgramsTabs';
import { MediaPickerField } from './MediaPickerField';

/* ============================================================================
 * 12. DONOR GROWTH, EXCHANGE RATES, UNIT COSTS & SIGNED MATCHING PLEDGES
 * ========================================================================== */
export function DonorGrowthTab({
  exchangeRates,
  unitCosts,
  matchingPledges,
  projects,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  exchangeRates: ExchangeRatesConfig;
  unitCosts: ProjectUnitCost[];
  matchingPledges: MatchingPledge[];
  projects: Project[];
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [ratesForm, setRatesForm] = useState<ExchangeRatesConfig>(exchangeRates);
  useEffect(() => {
    setRatesForm(exchangeRates);
  }, [exchangeRates]);

  const emptyUcForm = {
    id: '',
    projectId: projects[0]?.projectId || 'AURA-EDU-2027-001',
    budgetLineLabel: '',
    unitAmountBdt: 500,
    outcomeEn: '',
    outcomeBn: '',
    active: true,
  };
  const [ucForm, setUcForm] = useState(emptyUcForm);
  const ucFormRef = useRef<HTMLFormElement>(null);

  const emptyPledgeForm = {
    id: '',
    projectId: '',
    sponsorName: '',
    pledgeTitleEn: '',
    pledgeTitleBn: '',
    signedAgreementRef: '',
    signedDate: new Date().toISOString().slice(0, 10),
    capBdt: 100000,
    matchedSoFarBdt: 0,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '2027-06-30',
    active: true,
  };
  const [pledgeForm, setPledgeForm] = useState(emptyPledgeForm);
  const pledgeFormRef = useRef<HTMLFormElement>(null);

  return (
    <div className="space-y-8">
      {/* Exchange Rates & Recurring / Expatriate Gateway Controls */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/exchange-rates', {
              method: 'PUT',
              body: JSON.stringify(ratesForm),
            });
            setStatusMsg('Updated diaspora exchange rates & gateway readiness toggles.');
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4"
      >
        <div>
          <h2 className="font-serif text-2xl text-[#153B3A]">
            Expatriate Exchange Rates &amp; Recurring Gateway Controls
          </h2>
          <p className="text-xs text-[#536765] mt-1">
            Powers USD / GBP donor views with an explicit rate date and controls live automated recurring/international billing notices.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">1 USD in BDT</label>
            <input
              type="number"
              step="0.01"
              min="50"
              value={ratesForm.usdToBdt}
              onChange={(e) => setRatesForm({ ...ratesForm, usdToBdt: Number(e.target.value) || 120 })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">1 GBP in BDT</label>
            <input
              type="number"
              step="0.01"
              min="50"
              value={ratesForm.gbpToBdt}
              onChange={(e) => setRatesForm({ ...ratesForm, gbpToBdt: Number(e.target.value) || 152 })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Rate Date</label>
            <input
              type="date"
              value={ratesForm.rateDate}
              onChange={(e) => setRatesForm({ ...ratesForm, rateDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Rate Source Note</label>
            <input
              value={ratesForm.sourceNote}
              onChange={(e) => setRatesForm({ ...ratesForm, sourceNote: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-6 text-xs font-semibold text-[#153B3A]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={ratesForm.internationalGatewayEnabled}
              onChange={(e) => setRatesForm({ ...ratesForm, internationalGatewayEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Live International Card / Diaspora Gateway Connected</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={ratesForm.recurringGatewayEnabled}
              onChange={(e) => setRatesForm({ ...ratesForm, recurringGatewayEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Automated Monthly Recurring Billing Gateway Active</span>
          </label>
        </div>
        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          Save Exchange Rates &amp; Gateway Status
        </button>
      </form>

      {/* Truthful Unit Costs ("What your gift does") */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-5">
        <div>
          <h3 className="font-serif text-xl text-[#153B3A]">
            Project Unit Costs (&ldquo;What Your Gift Does&rdquo; · {unitCosts.length})
          </h3>
          <p className="text-xs text-[#536765] mt-1">
            Only projects with active unit costs linked to a budget line display donor outcome calculations. Projects with zero unit costs automatically hide the widget.
          </p>
        </div>
        {unitCosts.length > 0 && (
          <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
            {unitCosts.map((uc) => (
              <div key={uc.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <div>
                  <div className="font-semibold text-[#153B3A]">
                    <span className="font-mono text-[#007F78] mr-2">{uc.projectId}</span>
                    {formatCurrencyBdt(uc.unitAmountBdt)} → {uc.outcomeEn}
                  </div>
                  <div className="text-xs text-[#536765]">
                    Budget Line: {uc.budgetLineLabel} · {uc.active ? 'Active' : 'Inactive'}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setUcForm({
                        id: uc.id,
                        projectId: uc.projectId,
                        budgetLineLabel: uc.budgetLineLabel,
                        unitAmountBdt: uc.unitAmountBdt,
                        outcomeEn: uc.outcomeEn,
                        outcomeBn: uc.outcomeBn,
                        active: uc.active,
                      });
                      setTimeout(() => ucFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
                    }}
                    className="text-[#007F78] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/unit-costs/${encodeURIComponent(uc.id)}`, { method: 'DELETE' });
                        setStatusMsg(`Deleted unit cost ${uc.id}.`);
                      } catch (err) {
                        setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          ref={ucFormRef}
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminFetch('/api/admin/unit-costs', {
                method: 'POST',
                body: JSON.stringify(ucForm),
              });
              setStatusMsg('Saved budget-linked project unit cost.');
              setUcForm(emptyUcForm);
            } catch (err) {
              setErrMsg(err instanceof Error ? err.message : 'Save failed.');
            }
          }}
          className={`space-y-3 border-t pt-4 ${ucForm.id ? 'border-[#007F78] bg-[#F4F9F6]/40 p-4 rounded-md border' : 'border-[#DCE8E2]'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#153B3A]">
              {ucForm.id ? 'Edit Project Unit Cost' : 'Add Project Unit Cost'}
            </div>
            {ucForm.id && (
              <button
                type="button"
                onClick={() => setUcForm(emptyUcForm)}
                className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              aria-label="Project ID for unit cost"
              value={ucForm.projectId}
              onChange={(e) => setUcForm({ ...ucForm, projectId: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            >
              {projects.map((p) => (
                <option key={p.projectId} value={p.projectId}>
                  {p.projectId} — {p.titleEn}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Budget Line Label *"
              value={ucForm.budgetLineLabel}
              onChange={(e) => setUcForm({ ...ucForm, budgetLineLabel: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              required
              type="number"
              min={50}
              placeholder="Unit Cost (BDT)"
              value={ucForm.unitAmountBdt}
              onChange={(e) => setUcForm({ ...ucForm, unitAmountBdt: Number(e.target.value) || 0 })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Outcome Statement (English) * e.g. One child's workbooks for a term"
              value={ucForm.outcomeEn}
              onChange={(e) => setUcForm({ ...ucForm, outcomeEn: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              placeholder="Outcome Statement (Bangla)"
              value={ucForm.outcomeBn}
              onChange={(e) => setUcForm({ ...ucForm, outcomeBn: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#153B3A] cursor-pointer">
            <input
              type="checkbox"
              checked={ucForm.active}
              onChange={(e) => setUcForm({ ...ucForm, active: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Active on Public Donation Calculator</span>
          </label>
          <div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
            >
              {ucForm.id ? 'Update Unit Cost' : 'Add Unit Cost'}
            </button>
          </div>
        </form>
      </div>

      {/* Real Signed Matching Pledges */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-5">
        <div>
          <h3 className="font-serif text-xl text-[#153B3A]">
            Signed Matching Gift Pledges ({matchingPledges.length})
          </h3>
          <p className="text-xs text-[#536765] mt-1">
            Only record a matching campaign once a signed sponsor agreement exists with an explicit cap and end date.
          </p>
        </div>

        {matchingPledges.length > 0 && (
          <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
            {matchingPledges.map((mp) => (
              <div key={mp.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <div>
                  <div className="font-semibold text-[#153B3A]">
                    {mp.pledgeTitleEn} · {mp.sponsorName}
                  </div>
                  <div className="text-xs text-[#536765]">
                    Ref: {mp.signedAgreementRef} · Matched {formatCurrencyBdt(mp.matchedSoFarBdt)} / {formatCurrencyBdt(mp.capBdt)} · Ends {mp.endDate} · {mp.active ? 'Active' : 'Paused'}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setPledgeForm({
                        id: mp.id,
                        projectId: mp.projectId || '',
                        sponsorName: mp.sponsorName,
                        pledgeTitleEn: mp.pledgeTitleEn,
                        pledgeTitleBn: mp.pledgeTitleBn,
                        signedAgreementRef: mp.signedAgreementRef,
                        signedDate: mp.signedDate,
                        capBdt: mp.capBdt,
                        matchedSoFarBdt: mp.matchedSoFarBdt,
                        startDate: mp.startDate,
                        endDate: mp.endDate,
                        active: mp.active,
                      });
                      setTimeout(() => pledgeFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
                    }}
                    className="text-[#007F78] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/matching-pledges/${encodeURIComponent(mp.id)}`, { method: 'DELETE' });
                        setStatusMsg(`Deleted matching pledge ${mp.id}.`);
                      } catch (err) {
                        setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          ref={pledgeFormRef}
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminFetch('/api/admin/matching-pledges', {
                method: 'POST',
                body: JSON.stringify({
                  ...pledgeForm,
                  projectId: pledgeForm.projectId || null,
                }),
              });
              setStatusMsg(pledgeForm.id ? 'Updated signed matching gift pledge.' : 'Recorded signed matching gift pledge.');
              setPledgeForm(emptyPledgeForm);
            } catch (err) {
              setErrMsg(err instanceof Error ? err.message : 'Save failed.');
            }
          }}
          className={`space-y-3 border-t pt-4 ${pledgeForm.id ? 'border-[#007F78] bg-[#F4F9F6]/40 p-4 rounded-md border' : 'border-[#DCE8E2]'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#153B3A]">
              {pledgeForm.id ? 'Edit Signed Matching Pledge' : 'Record New Signed Matching Pledge'}
            </div>
            {pledgeForm.id && (
              <button
                type="button"
                onClick={() => setPledgeForm(emptyPledgeForm)}
                className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Sponsor Name *"
              value={pledgeForm.sponsorName}
              onChange={(e) => setPledgeForm({ ...pledgeForm, sponsorName: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              required
              placeholder="Signed Agreement Ref *"
              value={pledgeForm.signedAgreementRef}
              onChange={(e) => setPledgeForm({ ...pledgeForm, signedAgreementRef: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              required
              type="number"
              min={1000}
              placeholder="Cap Amount (BDT) *"
              value={pledgeForm.capBdt}
              onChange={(e) => setPledgeForm({ ...pledgeForm, capBdt: Number(e.target.value) || 0 })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              required
              placeholder="Campaign Title (EN) *"
              value={pledgeForm.pledgeTitleEn}
              onChange={(e) => setPledgeForm({ ...pledgeForm, pledgeTitleEn: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              placeholder="Campaign Title (BN)"
              value={pledgeForm.pledgeTitleBn}
              onChange={(e) => setPledgeForm({ ...pledgeForm, pledgeTitleBn: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <select
              aria-label="Matching Scope Project"
              value={pledgeForm.projectId}
              onChange={(e) => setPledgeForm({ ...pledgeForm, projectId: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            >
              <option value="">All Foundation Donations</option>
              {projects.map((p) => (
                <option key={p.projectId} value={p.projectId}>
                  {p.projectId}
                </option>
              ))}
            </select>
            <div>
              <label className="block text-[11px] font-semibold text-[#536765] mb-1">Signed Date</label>
              <input
                type="date"
                aria-label="Signed Date"
                value={pledgeForm.signedDate}
                onChange={(e) => setPledgeForm({ ...pledgeForm, signedDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#536765] mb-1">Campaign End Date</label>
              <input
                type="date"
                aria-label="Campaign End Date"
                value={pledgeForm.endDate}
                onChange={(e) => setPledgeForm({ ...pledgeForm, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#536765] mb-1">Matched So Far (BDT)</label>
              <input
                type="number"
                min={0}
                aria-label="Matched So Far (BDT)"
                value={pledgeForm.matchedSoFarBdt}
                onChange={(e) => setPledgeForm({ ...pledgeForm, matchedSoFarBdt: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#153B3A] cursor-pointer">
            <input
              type="checkbox"
              checked={pledgeForm.active}
              onChange={(e) => setPledgeForm({ ...pledgeForm, active: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Active Matching Pledge</span>
          </label>
          <div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
            >
              {pledgeForm.id ? 'Update Matching Pledge' : 'Record Signed Matching Pledge'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 13. FIELD DIARIES & STAFF AI WRITING HELPER (ALWAYS SAVES AS DRAFT)
 * ========================================================================== */
export function FieldDiariesTab({
  diaries,
  projects,
  aiBudget,
  adminFetch,
  onUploadFile,
  uploads,
  setStatusMsg,
  setErrMsg,
}: {
  diaries: FieldDiaryEntry[];
  projects: Project[];
  aiBudget: { spentUsd: number; capUsd: number };
  adminFetch: AdminFetchFn;
  onUploadFile: UploadFileFn;
  uploads: UploadedFileItem[];
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [aiMode, setAiMode] = useState<'draft-update' | 'translate-en-to-bn' | 'translate-bn-to-en'>('draft-update');
  const [aiProjectId, setAiProjectId] = useState(projects[0]?.projectId || 'AURA-EDU-2027-001');
  const [aiSource, setAiSource] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const emptyDiaryForm = {
    id: '',
    projectId: projects[0]?.projectId || 'AURA-EDU-2027-001',
    entryDate: new Date().toISOString().slice(0, 10),
    location: 'Dhaka, Bangladesh',
    officerName: '',
    titleEn: '',
    titleBn: '',
    bodyEn: '',
    bodyBn: '',
    imageUrl: '',
    photoPlace: 'Dhaka, Bangladesh',
    photoDate: new Date().toISOString().slice(0, 10),
    consentRecorded: false,
    isIllustration: false,
    status: 'Draft' as WorkflowStatus,
    aiAssistedDraft: false,
  };
  const [form, setForm] = useState(emptyDiaryForm);
  const formRef = useRef<HTMLFormElement>(null);

  const focusForm = () => {
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };

  const handleAiGenerate = async () => {
    if (!aiSource.trim()) {
      setErrMsg('Please enter field bullet points or text to translate.');
      return;
    }
    setAiBusy(true);
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const res = await adminFetch('/api/admin/ai/draft', {
        method: 'POST',
        body: JSON.stringify({
          mode: aiMode,
          projectId: aiProjectId,
          sourceText: aiSource,
        }),
      }) as {
        draft: {
          status: 'Draft';
          titleEn: string;
          titleBn: string;
          bodyEn: string;
          bodyBn: string;
          hadPiiRedacted: boolean;
        };
      };
      const d = res.draft;
      setForm((prev) => ({
        ...prev,
        projectId: aiProjectId,
        titleEn: d.titleEn || prev.titleEn,
        titleBn: d.titleBn || prev.titleBn,
        bodyEn: d.bodyEn || prev.bodyEn,
        bodyBn: d.bodyBn || prev.bodyBn,
        status: 'Draft',
        aiAssistedDraft: true,
      }));
      setStatusMsg(
        d.hadPiiRedacted
          ? 'AI Draft generated and saved into the form as Draft. Personal contact/ID details were stripped before sending to AI.'
          : 'AI Draft populated below as Draft. A human reviewer must approve before publishing.',
      );
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'AI helper unavailable.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Staff AI Writing Helper */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#007F78]">
            <Sparkles className="w-4 h-4" />
            <h2 className="font-serif text-xl text-[#153B3A]">
              Staff AI Writing &amp; Translation Helper (Always Draft)
            </h2>
          </div>
          <span className="text-xs font-mono text-[#536765]">
            Monthly AI budget: ${aiBudget.spentUsd.toFixed(4)} / ${aiBudget.capUsd.toFixed(2)}
          </span>
        </div>
        <div className="p-3 bg-[#F4F9F6] border border-[#DCE8E2] rounded text-xs text-[#153B3A]">
          <strong>Strict Privacy &amp; Human Gate:</strong> Never input beneficiary names, phone numbers, emails, or NID numbers. Any accidental PII is automatically stripped before reaching the server AI model, and AI output always enters as <strong>Draft</strong>.
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            aria-label="AI helper mode"
            value={aiMode}
            onChange={(e) => setAiMode(e.target.value as typeof aiMode)}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="draft-update">Draft bilingual field update from bullet notes</option>
            <option value="translate-en-to-bn">Translate English field text → Bangla</option>
            <option value="translate-bn-to-en">Translate Bangla field text → English</option>
          </select>
          <select
            aria-label="AI target project"
            value={aiProjectId}
            onChange={(e) => setAiProjectId(e.target.value)}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {projects.map((p) => (
              <option key={p.projectId} value={p.projectId}>
                {p.projectId} — {p.titleEn}
              </option>
            ))}
          </select>
        </div>
        <textarea
          rows={3}
          placeholder="Paste anonymized field notes or text to draft/translate (zero beneficiary names or PII)..."
          value={aiSource}
          onChange={(e) => setAiSource(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <button
          type="button"
          disabled={aiBusy}
          onClick={handleAiGenerate}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#153B3A] hover:bg-[#007F78] disabled:opacity-60 rounded-md cursor-pointer"
        >
          {aiBusy ? 'Generating Draft...' : 'Generate Draft into Diary Form'}
        </button>
      </div>

      {/* Existing Field Diaries List */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <h3 className="font-serif text-xl text-[#153B3A]">Field Officer Diaries ({diaries.length})</h3>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {diaries.map((d) => (
            <div key={d.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div>
                <div className="font-semibold text-[#153B3A]">{d.titleEn}</div>
                <div className="text-xs text-[#536765]">
                  {d.projectId} · {d.entryDate} · {d.officerName} · <strong className="text-[#007F78]">{d.status}</strong>
                  {d.aiAssistedDraft ? ' · AI-assisted draft' : ''}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: d.id,
                      projectId: d.projectId,
                      entryDate: d.entryDate,
                      location: d.location,
                      officerName: d.officerName,
                      titleEn: d.titleEn,
                      titleBn: d.titleBn,
                      bodyEn: d.bodyEn,
                      bodyBn: d.bodyBn,
                      imageUrl: d.imageUrl,
                      photoPlace: d.photoPlace || d.location,
                      photoDate: d.photoDate || d.entryDate,
                      consentRecorded: Boolean(d.consentRecorded),
                      isIllustration: Boolean(d.isIllustration),
                      status: d.status,
                      aiAssistedDraft: Boolean(d.aiAssistedDraft),
                    });
                    focusForm();
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit / Review
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/field-diaries/${encodeURIComponent(d.id)}`, { method: 'DELETE' });
                      setStatusMsg(`Deleted field diary ${d.id}.`);
                    } catch (err) {
                      setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                    }
                  }}
                  className="text-red-700 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Diary Form */}
      <form
        ref={formRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/field-diaries', {
              method: 'POST',
              body: JSON.stringify(form),
            });
            setStatusMsg(`Saved field diary (${form.status}).`);
            setForm(emptyDiaryForm);
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${form.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {form.id ? 'Edit / Moderate Field Diary' : 'Create Field Officer Diary'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(emptyDiaryForm)}
              className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            aria-label="Diary project"
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {projects.map((p) => (
              <option key={p.projectId} value={p.projectId}>
                {p.projectId}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Diary Date"
            value={form.entryDate}
            onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Workflow Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as WorkflowStatus })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="Draft">Draft</option>
            <option value="Review">Review</option>
            <option value="Approved">Approved</option>
            <option value="Published">Published</option>
            <option value="Archived">Archived</option>
          </select>
          <input
            placeholder="Location (e.g. Kaliganj, Gazipur)"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Project Officer Name"
            value={form.officerName}
            onChange={(e) => setForm({ ...form, officerName: e.target.value })}
            className="sm:col-span-2 px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            required
            placeholder="Title (English) *"
            value={form.titleEn}
            onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md sm:col-span-2"
          />
          <input
            placeholder="Title (Bangla)"
            value={form.titleBn}
            onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md sm:col-span-1"
          />
        </div>

        <MediaPickerField
          id="diary-img"
          label="Field Photo (Optional)"
          kind="image"
          value={form.imageUrl}
          uploads={uploads}
          onUploadFile={onUploadFile}
          onChange={(url) => setForm({ ...form, imageUrl: url })}
        />

        {form.imageUrl && (
          <div className="p-3.5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Photo Place"
                value={form.photoPlace}
                onChange={(e) => setForm({ ...form, photoPlace: e.target.value })}
                className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
              />
              <input
                type="date"
                aria-label="Diary Photo Date"
                value={form.photoDate}
                onChange={(e) => setForm({ ...form, photoDate: e.target.value })}
                className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
              />
            </div>
            <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#153B3A]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentRecorded}
                  onChange={(e) => setForm({ ...form, consentRecorded: e.target.checked })}
                  className="w-4 h-4 accent-[#007F78]"
                />
                <span>Consent recorded</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isIllustration}
                  onChange={(e) => setForm({ ...form, isIllustration: e.target.checked })}
                  className="w-4 h-4 accent-[#007F78]"
                />
                <span>Illustration</span>
              </label>
            </div>
          </div>
        )}

        <textarea
          rows={4}
          required
          placeholder="Diary Body (English) *"
          value={form.bodyEn}
          onChange={(e) => setForm({ ...form, bodyEn: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <textarea
          rows={4}
          placeholder="Diary Body (Bangla)"
          value={form.bodyBn}
          onChange={(e) => setForm({ ...form, bodyBn: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          Save Field Diary
        </button>
      </form>
    </div>
  );
}

/* ============================================================================
 * 14. PERSONAL FUNDRAISERS MODERATION TAB
 * ========================================================================== */
export function FundraisersModerationTab({
  fundraisers,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  fundraisers: PersonalFundraiser[];
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg?: (msg: string | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    titleEn: '',
    storyEn: '',
    goalBdt: 10000,
    status: 'Pending Approval' as PersonalFundraiser['status'],
    moderationNotes: '',
  });

  return (
    <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-[#153B3A]">
          Personal Fundraising Pages Moderation ({fundraisers.length})
        </h2>
        <p className="text-xs text-[#536765] mt-1">
          Supporter-created pages remain hidden in &ldquo;Pending Approval&rdquo; until reviewed and explicitly approved.
        </p>
      </div>
      {fundraisers.length === 0 ? (
        <p className="text-sm text-[#536765]">No supporter fundraising pages submitted yet.</p>
      ) : (
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {fundraisers.map((f) => (
            <div key={f.id} className="p-4 space-y-3 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#153B3A]">{f.titleEn}</div>
                  <div className="text-xs text-[#536765]">
                    {f.organizerName} ({f.organizerDistrict}) · {f.projectId} · Goal {formatCurrencyBdt(f.goalBdt)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label={`Moderation status for ${f.titleEn}`}
                    value={f.status}
                    onChange={async (e) => {
                      try {
                        await adminFetch(`/api/admin/fundraisers/${encodeURIComponent(f.id)}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        setStatusMsg(`Updated fundraiser "${f.titleEn}" to ${e.target.value}.`);
                      } catch (err) {
                        setErrMsg?.(err instanceof Error ? err.message : 'Update failed.');
                      }
                    }}
                    className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded bg-white"
                  >
                    <option value="Pending Approval">Pending Approval</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingId === f.id) {
                        setEditingId(null);
                      } else {
                        setEditingId(f.id);
                        setEditDraft({
                          titleEn: f.titleEn,
                          storyEn: f.storyEn,
                          goalBdt: f.goalBdt,
                          status: f.status,
                          moderationNotes: f.moderationNotes || '',
                        });
                      }
                    }}
                    className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/fundraisers/${encodeURIComponent(f.id)}`, { method: 'DELETE' });
                        setStatusMsg(`Deleted fundraiser ${f.id}.`);
                      } catch (err) {
                        setErrMsg?.(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#536765]">{f.storyEn}</p>

              {editingId === f.id && (
                <div className="p-3 bg-[#F4F9F6] border border-[#007F78] rounded-md space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      aria-label="Fundraiser Title"
                      value={editDraft.titleEn}
                      onChange={(e) => setEditDraft({ ...editDraft, titleEn: e.target.value })}
                      placeholder="Fundraiser Title"
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                    />
                    <input
                      type="number"
                      min={1000}
                      aria-label="Goal (BDT)"
                      value={editDraft.goalBdt}
                      onChange={(e) => setEditDraft({ ...editDraft, goalBdt: Number(e.target.value) || 1000 })}
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                    />
                  </div>
                  <textarea
                    rows={2}
                    aria-label="Fundraiser Story"
                    value={editDraft.storyEn}
                    onChange={(e) => setEditDraft({ ...editDraft, storyEn: e.target.value })}
                    placeholder="Supporter story"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                  />
                  <input
                    aria-label="Moderation Notes"
                    value={editDraft.moderationNotes}
                    onChange={(e) => setEditDraft({ ...editDraft, moderationNotes: e.target.value })}
                    placeholder="Internal moderation notes (optional)"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminFetch(`/api/admin/fundraisers/${encodeURIComponent(f.id)}`, {
                            method: 'PATCH',
                            body: JSON.stringify(editDraft),
                          });
                          setStatusMsg(`Saved edits to fundraiser "${editDraft.titleEn}".`);
                          setEditingId(null);
                        } catch (err) {
                          setErrMsg?.(err instanceof Error ? err.message : 'Save failed.');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#007F78] rounded cursor-pointer"
                    >
                      Save Fundraiser
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 15. VOLUNTEER HOURS APPROVAL TAB
 * ========================================================================== */
export function VolunteerHoursModerationTab({
  volunteerHours,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  volunteerHours: VolunteerHourEntry[];
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg?: (msg: string | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    activityTitle: '',
    district: '',
    activityDate: '',
    hours: 1,
    notes: '',
    status: 'Pending' as VolunteerHourEntry['status'],
  });

  return (
    <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-[#153B3A]">
          Volunteer Hours Log &amp; Approval ({volunteerHours.length})
        </h2>
        <p className="text-xs text-[#536765] mt-1">
          Only Approved entries count toward the public Community Volunteer Hours counter and Annual Report.
        </p>
      </div>
      {volunteerHours.length === 0 ? (
        <p className="text-sm text-[#536765]">No volunteer hours logged yet.</p>
      ) : (
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {volunteerHours.map((v) => (
            <div key={v.id} className="p-4 space-y-3 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#153B3A]">
                    {v.activityTitle} · <span className="text-[#007F78] font-mono">{v.hours} hrs</span>
                  </div>
                  <div className="text-xs text-[#536765]">
                    {v.volunteerName} {v.volunteerEmail ? `(${v.volunteerEmail})` : ''} · {v.district} · {v.activityDate}
                  </div>
                  {v.notes && <p className="text-xs text-[#536765] mt-1">{v.notes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label={`Approval status for ${v.volunteerName}`}
                    value={v.status}
                    onChange={async (e) => {
                      try {
                        await adminFetch(`/api/admin/volunteer-hours/${encodeURIComponent(v.id)}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        setStatusMsg(`Set volunteer hours log ${v.id} to ${e.target.value}.`);
                      } catch (err) {
                        setErrMsg?.(err instanceof Error ? err.message : 'Update failed.');
                      }
                    }}
                    className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded bg-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingId === v.id) {
                        setEditingId(null);
                      } else {
                        setEditingId(v.id);
                        setEditDraft({
                          activityTitle: v.activityTitle,
                          district: v.district,
                          activityDate: v.activityDate,
                          hours: v.hours,
                          notes: v.notes || '',
                          status: v.status,
                        });
                      }
                    }}
                    className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/volunteer-hours/${encodeURIComponent(v.id)}`, { method: 'DELETE' });
                        setStatusMsg(`Deleted volunteer hours log ${v.id}.`);
                      } catch (err) {
                        setErrMsg?.(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {editingId === v.id && (
                <div className="p-3 bg-[#F4F9F6] border border-[#007F78] rounded-md space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      aria-label="Activity Title"
                      value={editDraft.activityTitle}
                      onChange={(e) => setEditDraft({ ...editDraft, activityTitle: e.target.value })}
                      placeholder="Activity Title"
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                    />
                    <input
                      aria-label="District"
                      value={editDraft.district}
                      onChange={(e) => setEditDraft({ ...editDraft, district: e.target.value })}
                      placeholder="District"
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                    />
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="24"
                      aria-label="Verified Hours"
                      value={editDraft.hours}
                      onChange={(e) => setEditDraft({ ...editDraft, hours: Number(e.target.value) || 0.5 })}
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="date"
                      aria-label="Activity Date"
                      value={editDraft.activityDate}
                      onChange={(e) => setEditDraft({ ...editDraft, activityDate: e.target.value })}
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                    />
                    <input
                      aria-label="Volunteer Notes"
                      value={editDraft.notes}
                      onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                      placeholder="Activity notes"
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminFetch(`/api/admin/volunteer-hours/${encodeURIComponent(v.id)}`, {
                            method: 'PATCH',
                            body: JSON.stringify(editDraft),
                          });
                          setStatusMsg(`Updated volunteer hours log ${v.id}.`);
                          setEditingId(null);
                        } catch (err) {
                          setErrMsg?.(err instanceof Error ? err.message : 'Update failed.');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#007F78] rounded cursor-pointer"
                    >
                      Save Hours Log
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 16. DOUBLE OPT-IN MONTHLY NEWSLETTER DIGEST TAB
 * ========================================================================== */
export function NewsletterDigestTab({
  subscribers,
  issues,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  subscribers: NewsletterSubscriber[];
  issues: NewsletterIssue[];
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const emptyIssueForm = {
    id: '',
    monthLabel: new Date().toISOString().slice(0, 7),
    subjectEn: '',
    subjectBn: '',
    projectUpdateId: '',
    projectUpdateSummaryEn: '',
    projectUpdateSummaryBn: '',
    financialSummaryEn: '',
    financialSummaryBn: '',
  };
  const [form, setForm] = useState(emptyIssueForm);
  const formRef = useRef<HTMLFormElement>(null);

  const confirmedCount = subscribers.filter((s) => s.status === 'Confirmed').length;

  return (
    <div className="space-y-8">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">
            Double Opt-In Newsletter Subscribers ({confirmedCount} Confirmed / {subscribers.length} Total)
          </h2>
        </div>
        <p className="text-xs text-[#536765]">
          Privacy minimization: only subscriber email addresses and consent/confirmation dates are stored. Every digest includes a unique one-click unsubscribe link.
        </p>
        {subscribers.length > 0 && (
          <div className="overflow-x-auto border border-[#DCE8E2] rounded-md">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
                <tr>
                  <th className="p-3">Email</th>
                  <th className="p-3">Consent Date</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE8E2]">
                {subscribers.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-mono">{s.email}</td>
                    <td className="p-3">{s.consentDate}</td>
                    <td className="p-3 font-semibold text-[#007F78]">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <h3 className="font-serif text-xl text-[#153B3A]">Monthly Digest Issues ({issues.length})</h3>
        {issues.length > 0 && (
          <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
            {issues.map((issue) => (
              <div key={issue.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <div>
                  <div className="font-semibold text-[#153B3A]">
                    {issue.monthLabel} — {issue.subjectEn}
                  </div>
                  <div className="text-xs text-[#536765]">
                    Status: {issue.status} {issue.sentAt ? `· Dispatched ${issue.sentAt.slice(0, 10)} (${issue.recipientCount} recipients)` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  {issue.status === 'Draft' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setForm({
                            id: issue.id,
                            monthLabel: issue.monthLabel,
                            subjectEn: issue.subjectEn,
                            subjectBn: issue.subjectBn || '',
                            projectUpdateId: issue.projectUpdateId || '',
                            projectUpdateSummaryEn: issue.projectUpdateSummaryEn,
                            projectUpdateSummaryBn: issue.projectUpdateSummaryBn || '',
                            financialSummaryEn: issue.financialSummaryEn,
                            financialSummaryBn: issue.financialSummaryBn || '',
                          });
                          setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
                        }}
                        className="text-[#007F78] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await adminFetch(`/api/admin/newsletter/issues/${encodeURIComponent(issue.id)}/send`, {
                              method: 'POST',
                            });
                            setStatusMsg(`Logged monthly digest dispatch for ${issue.monthLabel}.`);
                          } catch (err) {
                            setErrMsg(err instanceof Error ? err.message : 'Dispatch failed.');
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#007F78] rounded cursor-pointer"
                      >
                        Mark &amp; Log Dispatch
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/newsletter/issues/${encodeURIComponent(issue.id)}`, {
                          method: 'DELETE',
                        });
                        setStatusMsg(`Deleted newsletter issue ${issue.monthLabel}.`);
                      } catch (err) {
                        setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          ref={formRef}
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminFetch('/api/admin/newsletter/issues', {
                method: 'POST',
                body: JSON.stringify(form),
              });
              setStatusMsg(`Saved monthly digest draft for ${form.monthLabel}.`);
              setForm(emptyIssueForm);
            } catch (err) {
              setErrMsg(err instanceof Error ? err.message : 'Save failed.');
            }
          }}
          className={`space-y-3 border-t pt-4 ${form.id ? 'border-[#007F78] bg-[#F4F9F6]/40 p-4 rounded-md border' : 'border-[#DCE8E2]'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#153B3A]">
              {form.id ? `Edit Monthly Digest Draft (${form.monthLabel})` : 'Compose New Monthly Digest Draft'}
            </div>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(emptyIssueForm)}
                className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Month (YYYY-MM)"
              value={form.monthLabel}
              onChange={(e) => setForm({ ...form, monthLabel: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              required
              placeholder="Subject (English) *"
              value={form.subjectEn}
              onChange={(e) => setForm({ ...form, subjectEn: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              placeholder="Subject (Bangla)"
              value={form.subjectBn}
              onChange={(e) => setForm({ ...form, subjectBn: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              rows={2}
              required
              placeholder="1. Monthly Project Update Summary (English) *"
              value={form.projectUpdateSummaryEn}
              onChange={(e) => setForm({ ...form, projectUpdateSummaryEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <textarea
              rows={2}
              placeholder="1. Monthly Project Update Summary (Bangla)"
              value={form.projectUpdateSummaryBn}
              onChange={(e) => setForm({ ...form, projectUpdateSummaryBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <textarea
              rows={2}
              required
              placeholder="2. Monthly Financial Summary (English) *"
              value={form.financialSummaryEn}
              onChange={(e) => setForm({ ...form, financialSummaryEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <textarea
              rows={2}
              placeholder="2. Monthly Financial Summary (Bangla)"
              value={form.financialSummaryBn}
              onChange={(e) => setForm({ ...form, financialSummaryBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
          >
            {form.id ? 'Update Monthly Digest Draft' : 'Save Monthly Digest Draft'}
          </button>
        </form>
      </div>
    </div>
  );
}
