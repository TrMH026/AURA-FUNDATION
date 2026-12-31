import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, Download, Printer, ShieldCheck } from 'lucide-react';
import { useApp, type PublicProject } from '../context/AppContext';
import type { DocumentItem, ImpactIndicator, ProjectUpdate } from '../shared/types';
import {
  computeMatchingPledgeProgress,
  computeProjectFinancials,
  computeUnitCostImpacts,
  formatCurrencyBdt,
  isSafeUrl,
} from '../shared/auraLogic';
import { PartnerCard } from '../components/PartnerCard';
import { EditorialPhotoFigure } from '../components/EditorialPhotoFigure';
import { ScrollRevealProgress } from '../components/ScrollReveal';

interface ProjectDetailPayload {
  project: PublicProject;
  updates: ProjectUpdate[];
  indicators: ImpactIndicator[];
  documents: DocumentItem[];
}

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const { bootstrap, lang, navigate } = useApp();
  const [data, setData] = useState<ProjectDetailPayload | null>(null);
  const [qrData, setQrData] = useState<{ verifyUrl: string; qrSvg: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const projectPartners = (bootstrap?.partners || []).filter((p) => p.projectId === projectId);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      fetch(`/api/public/projects/${encodeURIComponent(projectId)}`).then((r) => {
        if (!r.ok) throw new Error('Project record not found.');
        return r.json();
      }),
      fetch(`/api/public/projects/${encodeURIComponent(projectId)}/qr`).then((r) =>
        r.ok ? r.json() : null,
      ),
    ])
      .then(([projRes, qrRes]) => {
        if (!active) return;
        setData(projRes);
        if (qrRes) setQrData(qrRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load project record.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-sm text-[#536765]">
        Loading verified project record {projectId}...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 space-y-4">
        <h1 className="font-serif text-3xl text-[#153B3A]">Project Record Not Found</h1>
        <p className="text-sm text-[#536765]">{error || 'The requested Project ID does not exist.'}</p>
        <button
          type="button"
          onClick={() => navigate('/projects')}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
        >
          Back to All Projects
        </button>
      </div>
    );
  }

  const { project, updates, indicators, documents } = data;
  const fin = computeProjectFinancials(project);
  const progress = project.verifiedProgressPercent;
  const todayIso = new Date().toISOString().slice(0, 10);
  const unitImpacts = computeUnitCostImpacts(
    2500,
    bootstrap?.unitCosts || [],
    project.projectId,
  );
  const activePledge = (bootstrap?.matchingPledges || []).find(
    (p) =>
      computeMatchingPledgeProgress(p, todayIso).isActive &&
      (p.projectId === project.projectId || p.projectId === null),
  );
  const activePledgeStats = activePledge ? computeMatchingPledgeProgress(activePledge, todayIso) : null;
  const projectDiaries = (bootstrap?.fieldDiaries || []).filter((d) => d.projectId === project.projectId);
  const projectCommunityVoices = (bootstrap?.communityVerifications || []).filter(
    (v) => v.projectId === project.projectId,
  );

  return (
    <div className="bg-white">
      {/* Verification Header */}
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#007F78] hover:underline mb-6 cursor-pointer no-print"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Projects</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#536765]">
                <span className="font-mono font-semibold text-[#007F78]">{project.projectId}</span>
                <span aria-hidden="true">·</span>
                <span>{project.programArea}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#153B3A]">Status: {project.status}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Last updated: {project.lastUpdated}</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl text-[#153B3A] leading-tight">
                {lang === 'bn' ? project.titleBn : project.titleEn}
              </h1>

              <p className="text-base text-[#536765] leading-relaxed">
                {lang === 'bn' ? project.shortDescriptionBn : project.shortDescriptionEn}
              </p>

              <div className="flex flex-wrap gap-3 pt-2 no-print">
                {project.acceptsDonations && (
                  <button
                    type="button"
                    onClick={() => navigate(`/donate?project=${project.projectId}`)}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
                  >
                    Support This Project
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#153B3A] bg-white border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Print Verification Brief</span>
                </button>
              </div>
            </div>

            {/* Public QR Verification Card */}
            <div className="lg:col-span-4 bg-white border border-[#DCE8E2] rounded-lg p-5 flex items-center gap-4">
              <div className="shrink-0 border border-[#DCE8E2] rounded p-1.5 bg-white">
                {qrData?.qrSvg ? (
                  <img
                    src={`data:image/svg+xml;utf8,${encodeURIComponent(qrData.qrSvg)}`}
                    alt={`Public verification QR code for ${project.projectId}`}
                    className="w-24 h-24"
                  />
                ) : (
                  <div className="w-24 h-24 flex items-center justify-center text-xs text-[#536765]">
                    QR Ready
                  </div>
                )}
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-1 font-semibold text-[#007F78]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Public Project Verification</span>
                </div>
                <p className="font-mono text-[#153B3A] font-semibold">{project.projectId}</p>
                <p className="text-[#536765] leading-relaxed">
                  Scan to verify official status, progress, and financial summary. Confidential beneficiary PII is strictly excluded.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left 8 Columns: Narrative, Timeline, 8-Point Updates */}
        <div className="lg:col-span-8 space-y-12">
          <EditorialPhotoFigure
            src={project.imageUrl}
            alt={lang === 'bn' ? project.titleBn : project.titleEn}
            lang={lang}
            photoPlace={project.photoPlace}
            photoDate={project.photoDate}
            isIllustration={project.isIllustration}
            consentRecorded={project.consentRecorded}
            aspectClassName="aspect-[16/9] w-full"
          />

          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl text-[#153B3A] mb-2">Problem Statement</h2>
              <p className="text-sm sm:text-base text-[#536765] leading-relaxed">
                {project.problemStatement}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-2xl text-[#153B3A] mb-3">Project Objectives</h2>
              <ul className="space-y-2 text-sm text-[#153B3A]">
                {project.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-[#007F78] mt-0.5">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-serif text-2xl text-[#153B3A] mb-2">Target Beneficiaries</h2>
              <p className="text-sm text-[#536765] leading-relaxed">{project.targetBeneficiaries}</p>
            </div>
          </div>

          {/* Project Timeline & Milestones */}
          <div className="space-y-4 pt-6 border-t border-[#DCE8E2]">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#153B3A]">
                Activity Timeline &amp; Verified Progress
              </h2>
              <span className="font-mono text-sm font-semibold text-[#007F78] tabular-nums">
                {progress !== null ? `${progress}% Completed` : 'Pending Baseline'}
              </span>
            </div>

            <ScrollRevealProgress
              percent={progress ?? 0}
              barClassName="bg-[#42B86B]"
              trackClassName="bg-[#F4F9F6] border border-[#DCE8E2]"
              ariaLabel="Project verified activity progress"
            />

            <ol className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-lg">
              {project.activities.map((act) => (
                <li key={act.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {act.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#42B86B] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#DCE8E2] shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-[#153B3A]">{act.title}</p>
                      <p className="text-xs text-[#536765]">
                        {act.completed ? 'Completed & Verified' : 'Planned Milestone'}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#536765] tabular-nums shrink-0">
                    {act.targetDate}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {/* 8-Point Editorial Update History */}
          <div className="space-y-4 pt-6 border-t border-[#DCE8E2]">
            <h2 className="font-serif text-2xl text-[#153B3A]">Official Project Update History</h2>
            {updates.length === 0 ? (
              <p className="text-sm text-[#536765]">
                No field updates published yet. Updates are added through AURA’s Admin Control Panel following our 8-point evidence workflow.
              </p>
            ) : (
              <div className="space-y-6">
                {updates.map((upd) => (
                  <article
                    key={upd.id}
                    className="border border-[#DCE8E2] rounded-lg p-6 space-y-4 bg-[#F4F9F6]/50"
                  >
                    <div className="text-xs text-[#536765] flex flex-wrap gap-2">
                      <span className="font-mono tabular-nums text-[#007F78]">{upd.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{upd.whereHappened}</span>
                      <span aria-hidden="true">·</span>
                      <span>Logged by {upd.authorName}</span>
                    </div>
                    <h3 className="font-serif text-xl text-[#153B3A]">{upd.title}</h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                      <div>
                        <dt className="font-semibold text-[#153B3A]">What Happened</dt>
                        <dd className="text-[#536765] mt-0.5">{upd.whatHappened}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#153B3A]">Who Participated</dt>
                        <dd className="text-[#536765] mt-0.5">{upd.whoParticipated}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#153B3A]">Objective</dt>
                        <dd className="text-[#536765] mt-0.5">{upd.objective || 'Aligned to project plan'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#153B3A]">Achieved</dt>
                        <dd className="text-[#536765] mt-0.5">{upd.achieved || 'Logged in progress tracker'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#153B3A]">Supporting Evidence</dt>
                        <dd className="text-[#536765] mt-0.5">{upd.evidence || 'Archived internally'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#153B3A]">Next Steps</dt>
                        <dd className="text-[#536765] mt-0.5">{upd.nextSteps || 'Continued implementation'}</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Linked Indicators & Evaluation */}
          <div className="space-y-4 pt-6 border-t border-[#DCE8E2]">
            <h2 className="font-serif text-2xl text-[#153B3A]">Evaluation &amp; M&amp;E Indicators</h2>
            <p className="text-sm text-[#536765]">{project.evaluationResults}</p>
            {indicators.length > 0 && (
              <div className="overflow-x-auto border border-[#DCE8E2] rounded-lg">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2] text-[#153B3A]">
                    <tr>
                      <th className="p-3 font-semibold">Indicator</th>
                      <th className="p-3 font-semibold">Type</th>
                      <th className="p-3 font-semibold">Baseline</th>
                      <th className="p-3 font-semibold">Target</th>
                      <th className="p-3 font-semibold">Actual Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE8E2] tabular-nums">
                    {indicators.map((ind) => (
                      <tr key={ind.id}>
                        <td className="p-3 font-medium text-[#153B3A]">{ind.title}</td>
                        <td className="p-3 text-[#007F78] font-medium">{ind.indicatorType}</td>
                        <td className="p-3 text-[#536765]">{ind.baseline}</td>
                        <td className="p-3 text-[#536765]">{ind.target}</td>
                        <td className="p-3 text-[#153B3A]">{ind.actualResult}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Community Delivery Verification */}
          <div className="space-y-4 pt-6 border-t border-[#DCE8E2]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl text-[#153B3A]">Community Delivery Verification</h2>
              <button
                type="button"
                onClick={() => navigate('/community-voice')}
                className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer no-print"
              >
                Submit Field Verification →
              </button>
            </div>
            {projectCommunityVoices.length === 0 ? (
              <p className="text-sm text-[#536765]">
                No moderator-verified community delivery checks logged for {project.projectId} yet. Residents and local observers may submit anonymous feedback via Community Voice.
              </p>
            ) : (
              <div className="space-y-3">
                {projectCommunityVoices.map((cv) => (
                  <div key={cv.id} className="p-4 border border-[#DCE8E2] rounded-lg bg-[#F4F9F6]/60 space-y-1.5 text-sm">
                    <div className="flex flex-wrap justify-between gap-2 text-xs font-mono text-[#007F78]">
                      <span>{cv.unionOrArea}, {cv.district}</span>
                      <span>Verified Delivery: {cv.deliveredAsStated} ({cv.rating}/5)</span>
                    </div>
                    <p className="text-[#153B3A]">{cv.feedback}</p>
                    {cv.moderatorNotes && (
                      <p className="text-xs text-[#536765]">Moderator Note: {cv.moderatorNotes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Columns: What Your Gift Does (strictly truthful), Matching Pledge, Financials */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Phase 6: "What your gift does" — strictly hidden if 0 real budget unit costs exist */}
          {unitImpacts.length > 0 && (
            <div className="border border-[#007F78] bg-[#F4F9F6] rounded-lg p-6 space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
                {lang === 'bn' ? 'আপনার অনুদান যা করে' : 'What Your Gift Does (Budget-Linked)'}
              </p>
              <ul className="space-y-2.5 text-xs">
                {unitImpacts.map((row) => (
                  <li key={row.unitCost.id} className="bg-white border border-[#DCE8E2] rounded p-3 space-y-1">
                    <div className="font-mono font-semibold text-[#007F78]">
                      ৳{row.unitCost.unitAmountBdt.toLocaleString()} = {lang === 'bn' ? row.unitCost.outcomeBn : row.unitCost.outcomeEn}
                    </div>
                    <p className="text-[11px] text-[#536765]">
                      Budget Line: {row.unitCost.budgetLineLabel}
                    </p>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => navigate(`/donate?project=${project.projectId}`)}
                className="w-full py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded cursor-pointer no-print"
              >
                {lang === 'bn' ? 'এই প্রকল্পে সহায়তা করুন' : 'Support This Budget Line'}
              </button>
            </div>
          )}

          {/* Phase 6: Signed Matching Pledge banner — hidden unless admin added an active signed pledge */}
          {activePledge && activePledgeStats && (
            <div className="border border-[#42B86B] bg-white rounded-lg p-5 space-y-2.5">
              <p className="text-xs font-mono uppercase text-[#007F78]">Signed Matching Gift Active</p>
              <h3 className="font-serif text-lg font-semibold text-[#153B3A]">
                {lang === 'bn' ? activePledge.pledgeTitleBn : activePledge.pledgeTitleEn}
              </h3>
              <p className="text-xs text-[#536765]">
                Sponsor: {activePledge.sponsorName} · Ref: {activePledge.signedAgreementRef} · Ends {activePledge.endDate}
              </p>
              <ScrollRevealProgress
                percent={activePledgeStats.progressPercent}
                barClassName="bg-[#007F78]"
                trackClassName="bg-[#F4F9F6]"
                ariaLabel="Matching gift cap progress"
              />
              <div className="flex justify-between text-xs font-mono text-[#153B3A]">
                <span>Matched: ৳{activePledgeStats.matchedSoFarBdt.toLocaleString()}</span>
                <span>Cap: ৳{activePledgeStats.capBdt.toLocaleString()}</span>
              </div>
            </div>
          )}

          <div className="border border-[#DCE8E2] rounded-lg p-6 space-y-4">
            <h2 className="font-serif text-xl text-[#153B3A]">Project Financial Summary</h2>
            <p className="text-xs text-[#536765]">
              Commitments are tracked separately from actual received and spent funds.
            </p>
            <dl className="divide-y divide-[#DCE8E2] text-sm tabular-nums">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Approved Budget</dt>
                <dd className="font-semibold text-[#153B3A]">{formatCurrencyBdt(fin.approved, lang)}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Funding Received</dt>
                <dd className="font-semibold text-[#007F78]">{formatCurrencyBdt(fin.received, lang)}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Funding Committed</dt>
                <dd className="text-[#153B3A]">{formatCurrencyBdt(fin.committed, lang)}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Funds Transferred</dt>
                <dd className="text-[#153B3A]">{formatCurrencyBdt(fin.transferred, lang)}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Expenditure to Date</dt>
                <dd className="text-[#153B3A]">{formatCurrencyBdt(fin.spent, lang)}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Remaining Funds On Hand</dt>
                <dd className="font-semibold text-[#153B3A]">{formatCurrencyBdt(fin.remainingFundsOnHand, lang)}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#536765]">Remaining Funding Gap</dt>
                <dd className="text-[#536765]">{formatCurrencyBdt(fin.fundingGap, lang)}</dd>
              </div>
            </dl>
          </div>

          <div className="border border-[#DCE8E2] rounded-lg p-6 space-y-4">
            <h2 className="font-serif text-xl text-[#153B3A]">Governance &amp; Operations Record</h2>
            <dl className="space-y-3 text-xs sm:text-sm">
              <div>
                <dt className="text-[#536765]">Geographic Location</dt>
                <dd className="font-medium text-[#153B3A]">{project.location} ({project.district})</dd>
              </div>
              <div>
                <dt className="text-[#536765]">Implementation Period</dt>
                <dd className="font-medium text-[#153B3A] tabular-nums">
                  {project.startDate} — {project.endDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#536765]">Project Manager</dt>
                <dd className="font-medium text-[#153B3A]">{project.projectManager}</dd>
              </div>
              <div>
                <dt className="text-[#536765]">Implementing Partners</dt>
                <dd className="font-medium text-[#153B3A]">{project.implementingPartners}</dd>
              </div>
              <div>
                <dt className="text-[#536765]">Funding Sources</dt>
                <dd className="font-medium text-[#153B3A]">{project.fundingSources}</dd>
              </div>
            </dl>
          </div>

          {projectPartners.length > 0 && (
            <div className="border border-[#DCE8E2] rounded-lg pt-6">
              <h2 className="font-serif text-xl text-[#153B3A] px-4">{lang === 'bn' ? 'প্রকল্পের অংশীদার' : 'Project Partners'}</h2>
              <ul className="divide-y divide-[#DCE8E2]">
                {projectPartners.map((p) => (
                  <PartnerCard key={p.id} partner={p} showProject={false} />
                ))}
              </ul>
            </div>
          )}

          {documents.length > 0 && (
            <div className="border border-[#DCE8E2] rounded-lg p-6 space-y-3">
              <h2 className="font-serif text-xl text-[#153B3A]">Related Public Documents</h2>
              <ul className="space-y-2.5 text-sm">
                {documents.map((doc) => (
                  <li key={doc.id} className="pb-2.5 border-b last:border-b-0 border-[#DCE8E2] space-y-1">
                    <p className="font-medium text-[#153B3A]">{doc.title}</p>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#536765]">
                      <span>{doc.category} · {doc.version}</span>
                      {doc.fileUrl && isSafeUrl(doc.fileUrl) && (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#007F78] hover:underline"
                        >
                          <Download className="w-3 h-3" aria-hidden="true" />
                          <span>PDF</span>
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {projectDiaries.length > 0 && (
            <div className="border border-[#DCE8E2] rounded-lg p-6 space-y-3">
              <h2 className="font-serif text-xl text-[#153B3A]">
                {lang === 'bn' ? 'মাঠপর্যায়ের ডায়েরি' : 'Officer Field Diaries'}
              </h2>
              <ul className="space-y-3 text-xs">
                {projectDiaries.map((d) => (
                  <li key={d.id} className="pb-2.5 border-b last:border-b-0 border-[#DCE8E2] space-y-1">
                    <span className="font-mono text-[#007F78]">{d.entryDate} · {d.officerName}</span>
                    <p className="font-semibold text-[#153B3A]">{lang === 'bn' ? d.titleBn : d.titleEn}</p>
                    <button
                      type="button"
                      onClick={() => navigate('/field-diaries')}
                      className="text-[#007F78] hover:underline cursor-pointer"
                    >
                      Read in Field Diaries
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
