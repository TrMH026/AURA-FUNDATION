import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, HandHeart, PlusCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';
import { formatCurrencyBdt } from '../shared/auraLogic';
import { ScrollRevealProgress } from '../components/ScrollReveal';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

export function FundraisersPage({ slug }: { slug?: string }) {
  const { bootstrap, lang, navigate } = useApp();
  const fundraisers = bootstrap?.fundraisers || [];
  const projects = bootstrap?.projects || [];

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState({
    projectId: projects[0]?.projectId || '',
    organizerName: '',
    organizerEmail: '',
    organizerDistrict: 'Dhaka',
    titleEn: '',
    titleBn: '',
    storyEn: '',
    storyBn: '',
    goalBdt: '25000',
    consentGiven: false,
    honeypot: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!form.projectId && projects.length > 0) {
      setForm((prev) => ({ ...prev, projectId: projects[0].projectId }));
    }
  }, [projects, form.projectId]);

  const activeFundraiser = slug ? fundraisers.find((f) => f.slug === slug) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmittedNotice(null);
    try {
      const res = await botCheckFetch('/api/fundraisers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          goalBdt: Number(form.goalBdt),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit personal fundraiser.');
      setSubmittedNotice(data.message);
      setForm({
        projectId: projects[0]?.projectId || '',
        organizerName: '',
        organizerEmail: '',
        organizerDistrict: 'Dhaka',
        titleEn: '',
        titleBn: '',
        storyEn: '',
        storyBn: '',
        goalBdt: '25000',
        consentGiven: false,
        honeypot: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  if (slug && activeFundraiser) {
    const linkedProject = projects.find((p) => p.projectId === activeFundraiser.projectId);
    const pct =
      activeFundraiser.goalBdt > 0
        ? Math.min(100, Math.round((activeFundraiser.raisedBdt / activeFundraiser.goalBdt) * 100))
        : 0;
    return (
      <div className="bg-white">
        <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
            <button
              type="button"
              onClick={() => navigate('/fundraisers')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#007F78] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Supporter Fundraisers</span>
            </button>
            <p className="text-xs font-mono text-[#007F78]">
              Linked Project: {activeFundraiser.projectId} · Moderator Approved
            </p>
            <h1 className="editorial-headline text-3xl sm:text-4xl font-bold text-[#153B3A]">
              {lang === 'bn' ? activeFundraiser.titleBn : activeFundraiser.titleEn}
            </h1>
            <p className="text-sm text-[#536765]">
              Organized by <strong className="text-[#153B3A]">{activeFundraiser.organizerName}</strong> ({activeFundraiser.organizerDistrict})
            </p>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
          <div className="p-6 rounded-xl border border-[#DCE8E2] bg-[#F4F9F6] space-y-4">
            <div className="flex justify-between items-baseline text-sm tabular-nums">
              <span>
                Raised: <strong className="text-[#007F78]">{formatCurrencyBdt(activeFundraiser.raisedBdt, lang)}</strong>
              </span>
              <span className="text-[#536765]">
                Goal: {formatCurrencyBdt(activeFundraiser.goalBdt, lang)} ({pct}%)
              </span>
            </div>
            <ScrollRevealProgress percent={pct} ariaLabel="Fundraiser goal progress" />
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/donate?project=${encodeURIComponent(activeFundraiser.projectId)}&fundraiser=${encodeURIComponent(activeFundraiser.slug)}`,
                  )
                }
                className="px-5 py-2.5 text-sm font-semibold bg-[#007F78] hover:bg-[#006660] text-white rounded-md cursor-pointer"
              >
                Support This Supporter Page
              </button>
              {linkedProject && (
                <button
                  type="button"
                  onClick={() => navigate(`/projects/${linkedProject.projectId}`)}
                  className="px-4 py-2.5 text-sm font-medium bg-white border border-[#DCE8E2] text-[#153B3A] rounded-md cursor-pointer"
                >
                  Inspect Linked Project Passport ({linkedProject.projectId})
                </button>
              )}
            </div>
          </div>

          <article className="editorial-two-col text-base text-[#153B3A] leading-relaxed">
            <p className="editorial-dropcap">
              {lang === 'bn' ? activeFundraiser.storyBn : activeFundraiser.storyEn}
            </p>
          </article>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
              {lang === 'bn' ? 'মডারেশন-নিয়ন্ত্রিত ব্যক্তিগত ক্যাম্পেইন' : 'Moderated Peer-to-Peer Campaigns'}
            </p>
            <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
              {lang === 'bn' ? 'সহায়তাকারীদের ব্যক্তিগত তহবিল সংগ্রহ' : 'Supporter Fundraising Pages'}
            </h1>
            <p className="mt-4 text-base text-[#536765] max-w-2xl leading-relaxed">
              Supporters can launch a personal fundraising page linked directly to a verified AURA project. Every page is held for administrator moderation before becoming public, and 100% of funds flow directly into AURA’s project ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#007F78] hover:bg-[#006660] text-white rounded-md cursor-pointer self-start"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{showCreateForm ? 'Hide Proposal Form' : 'Start a Personal Fundraiser'}</span>
          </button>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {showCreateForm && (
          <form
            onSubmit={handleSubmit}
            className="border-2 border-[#007F78] rounded-xl p-6 sm:p-8 bg-[#F4F9F6] space-y-5"
          >
            <div className="space-y-1">
              <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                Submit a Personal Fundraising Page (Held for Moderation)
              </h2>
              <p className="text-xs text-[#536765]">
                New pages are reviewed by an AURA administrator against our safeguarding and accuracy standards before publication.
              </p>
            </div>

            {submittedNotice ? (
              <div className="p-4 rounded-lg bg-white border border-[#42B86B] flex items-start gap-2.5 text-sm text-[#153B3A]">
                <CheckCircle2 className="w-5 h-5 text-[#42B86B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Submitted for Admin Moderation</p>
                  <p className="text-xs text-[#536765] mt-1">{submittedNotice}</p>
                </div>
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="p2p-project" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Linked Verified Project *
                    </label>
                    <select
                      id="p2p-project"
                      value={form.projectId}
                      onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                    >
                      {projects.map((p) => (
                        <option key={p.projectId} value={p.projectId}>
                          {p.projectId} — {p.titleEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="p2p-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Your Full Name *
                    </label>
                    <input
                      id="p2p-name"
                      type="text"
                      required
                      value={form.organizerName}
                      onChange={(e) => setForm({ ...form, organizerName: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="p2p-email" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Email (Private, Never Public) *
                    </label>
                    <input
                      id="p2p-email"
                      type="email"
                      required
                      value={form.organizerEmail}
                      onChange={(e) => setForm({ ...form, organizerEmail: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="p2p-district" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      District / City
                    </label>
                    <input
                      id="p2p-district"
                      type="text"
                      value={form.organizerDistrict}
                      onChange={(e) => setForm({ ...form, organizerDistrict: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="p2p-goal" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Fundraising Goal (BDT, min 5,000) *
                    </label>
                    <input
                      id="p2p-goal"
                      type="number"
                      min={5000}
                      required
                      value={form.goalBdt}
                      onChange={(e) => setForm({ ...form, goalBdt: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="p2p-title" className="block text-xs font-semibold text-[#153B3A] mb-1">
                      Campaign Title (English) *
                    </label>
                    <input
                      id="p2p-title"
                      type="text"
                      required
                      value={form.titleEn}
                      onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                      placeholder="e.g. Dhaka Alumni Run for Char Education"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="p2p-story" className="block text-xs font-semibold text-[#153B3A] mb-1">
                    Why You Are Fundraising (English / Bilingual) *
                  </label>
                  <textarea
                    id="p2p-story"
                    rows={3}
                    required
                    value={form.storyEn}
                    onChange={(e) => setForm({ ...form, storyEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-[#153B3A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consentGiven}
                    onChange={(e) => setForm({ ...form, consentGiven: e.target.checked })}
                    className="mt-0.5 accent-[#007F78]"
                  />
                  <span>
                    I understand my page is held for AURA moderation before public listing, and funds collected go directly to the selected AURA project ledger.
                  </span>
                </label>

                {error && <p className="text-xs text-red-700">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-semibold bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 text-white rounded-md cursor-pointer"
                >
                  {submitting ? 'Submitting for Review...' : 'Submit Fundraiser for Moderation'}
                </button>
              </>
            )}
          </form>
        )}

        <NakshiKanthaDivider label="Approved Supporter Campaigns" />

        {fundraisers.length === 0 ? (
          <div className="p-10 text-center border border-[#DCE8E2] rounded-xl bg-[#F4F9F6] space-y-3">
            <HandHeart className="w-8 h-8 text-[#007F78] mx-auto" />
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
              No Public Supporter Fundraisers Published Yet
            </h2>
            <p className="text-sm text-[#536765] max-w-xl mx-auto">
              Supporter-created campaigns appear here only after administrator moderation and approval. Be the first supporter to start one linked to a verified project.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {fundraisers.map((f) => {
              const pct = f.goalBdt > 0 ? Math.min(100, Math.round((f.raisedBdt / f.goalBdt) * 100)) : 0;
              return (
                <article key={f.id} className="border border-[#DCE8E2] rounded-xl p-6 flex flex-col justify-between gap-4 bg-white">
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-[#007F78]">{f.projectId}</div>
                    <h2 className="editorial-headline text-xl font-bold text-[#153B3A]">
                      {lang === 'bn' ? f.titleBn : f.titleEn}
                    </h2>
                    <p className="text-xs text-[#536765]">
                      By {f.organizerName} · {f.organizerDistrict}
                    </p>
                    <p className="text-sm text-[#536765] line-clamp-3">
                      {lang === 'bn' ? f.storyBn : f.storyEn}
                    </p>
                  </div>
                  <div className="space-y-3 pt-3 border-t border-[#DCE8E2]">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="font-semibold text-[#007F78]">
                        {formatCurrencyBdt(f.raisedBdt, lang)} raised
                      </span>
                      <span className="text-[#536765]">
                        Goal {formatCurrencyBdt(f.goalBdt, lang)}
                      </span>
                    </div>
                    <ScrollRevealProgress percent={pct} ariaLabel={`${f.titleEn} goal progress`} />
                    <button
                      type="button"
                      onClick={() => navigate(`/fundraisers/${f.slug}`)}
                      className="w-full py-2 text-xs font-semibold text-[#153B3A] border border-[#DCE8E2] hover:border-[#007F78] rounded cursor-pointer"
                    >
                      View &amp; Support Page
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
