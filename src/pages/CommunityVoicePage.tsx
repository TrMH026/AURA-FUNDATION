import React, { useState } from 'react';
import { CheckCircle2, MessageSquare, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

export function CommunityVoicePage() {
  const { bootstrap, lang, navigate } = useApp();
  const projects = bootstrap?.projects || [];
  const verifiedVoices = bootstrap?.communityVerifications || [];

  const [projectId, setProjectId] = useState(projects[0]?.projectId || '');
  const [district, setDistrict] = useState(projects[0]?.district || '');
  const [unionOrArea, setUnionOrArea] = useState('');
  const [deliveredAsStated, setDeliveredAsStated] = useState<'Yes' | 'Partially' | 'Concern Raised'>('Yes');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleProjectChange = (nextId: string) => {
    setProjectId(nextId);
    const match = projects.find((p) => p.projectId === nextId);
    if (match) setDistrict(match.district);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMessage(null);
    setSubmitError(null);
    try {
      const res = await botCheckFetch('/api/community-verifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          district,
          unionOrArea,
          deliveredAsStated,
          rating,
          feedback,
          consentGiven,
          honeypot,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not submit community observation.');
      setSubmitMessage(
        json.message ||
          'Thank you. Your anonymous community verification report was received and enters moderator review.',
      );
      setUnionOrArea('');
      setFeedback('');
      setConsentGiven(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-4">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn'
              ? 'জনগোষ্ঠীর সরাসরি মতামত ও বাস্তবায়ন যাচাই'
              : 'Community Feedback & Delivery Check'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] max-w-3xl">
            {lang === 'bn'
              ? 'কমিউনিটি ভয়েস ও প্রকল্প বাস্তবায়ন যাচাই'
              : 'Community Voice & Delivery Check'}
          </h1>
          <p className="text-base text-[#536765] max-w-2xl leading-relaxed">
            {lang === 'bn'
              ? 'মাঠপর্যায়ের মানুষ, শিক্ষক ও স্থানীয় পর্যবেক্ষকরা নাম বা ফোন নম্বর না দিয়েই জানাতে পারেন যে প্রকল্পের কাজ সঠিকভাবে পৌঁছেছে কি না।'
              : 'Accountability starts with the people our work serves. Local community members can share whether promised supplies and support arrived fairly—without sharing any name, phone number, or ID.'}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Privacy-First Submission Form */}
        <div className="lg:col-span-5 border border-[#DCE8E2] rounded-xl p-6 sm:p-7 bg-[#F4F9F6] space-y-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007F78]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'ব্যক্তিগত তথ্যহীন বেনামী পর্যবেক্ষণ'
                  : 'Anonymous Feedback (No Personal Info Collected)'}
              </span>
            </div>
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
              {lang === 'bn' ? 'প্রকল্প বাস্তবায়ন যাচাই করুন' : 'Share a Delivery Check'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Honeypot anti-spam trap */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="cv-hp">Leave this field empty</label>
              <input
                id="cv-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="cv-project" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Registered Project *
              </label>
              <select
                id="cv-project"
                required
                value={projectId}
                onChange={(e) => handleProjectChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
              >
                {projects.map((p) => (
                  <option key={p.projectId} value={p.projectId}>
                    {p.projectId} — {lang === 'bn' ? p.titleBn : p.titleEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cv-district" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  District *
                </label>
                <input
                  id="cv-district"
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="cv-union" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Union / Upazila / Ward *
                </label>
                <input
                  id="cv-union"
                  type="text"
                  required
                  placeholder="e.g. Ward 4, Mirpur"
                  value={unionOrArea}
                  onChange={(e) => setUnionOrArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cv-delivered" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Delivered as Stated? *
                </label>
                <select
                  id="cv-delivered"
                  value={deliveredAsStated}
                  onChange={(e) => setDeliveredAsStated(e.target.value as 'Yes' | 'Partially' | 'Concern Raised')}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                >
                  <option value="Yes">Yes — Delivered Fairly</option>
                  <option value="Partially">Partially Delivered</option>
                  <option value="Concern Raised">Concern Raised</option>
                </select>
              </div>
              <div>
                <label htmlFor="cv-rating" className="block text-xs font-semibold text-[#153B3A] mb-1">
                  Community Confidence (1–5) *
                </label>
                <select
                  id="cv-rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
                >
                  <option value={5}>5 / 5 — High</option>
                  <option value={4}>4 / 5 — Good</option>
                  <option value={3}>3 / 5 — Fair</option>
                  <option value={2}>2 / 5 — Needs Improvement</option>
                  <option value={1}>1 / 5 — Urgent Review Needed</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="cv-feedback" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Field Observation (Do NOT include names, phones, or NIDs) *
              </label>
              <textarea
                id="cv-feedback"
                rows={4}
                required
                minLength={10}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Describe what activities, materials, or services reached the community..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E2] rounded-md"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#153B3A] cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#007F78]"
              />
              <span>
                I confirm this observation contains no personal contact info, phone numbers, or beneficiary names, and may be published anonymously after moderation.
              </span>
            </label>

            {submitError && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                {submitError}
              </div>
            )}
            {submitMessage && (
              <div role="status" className="p-3 bg-white border border-[#42B86B] rounded text-xs text-[#153B3A]">
                {submitMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Anonymous Verification'}
            </button>
          </form>

          <p className="text-[11px] text-[#536765]">
            For confidential safeguarding or misconduct disclosures, please use our encrypted{' '}
            <button
              type="button"
              onClick={() => navigate('/transparency/report-concern')}
              className="text-[#007F78] font-semibold hover:underline cursor-pointer"
            >
              Safeguarding Reporting Desk
            </button>
            .
          </p>
        </div>

        {/* Right: Moderator-Verified Public Community Voices */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A] flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#007F78]" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'যাচাইকৃত জনগোষ্ঠীর পর্যবেক্ষণ'
                  : 'Moderator-Verified Community Observations'}
              </span>
            </h2>
            <span className="text-xs font-mono text-[#536765]">
              {verifiedVoices.length} Verified Record(s)
            </span>
          </div>

          <NakshiKanthaDivider label="Public Beneficiary Accountability Feed" />

          {verifiedVoices.length === 0 ? (
            <div className="border border-[#DCE8E2] rounded-xl p-8 bg-[#F4F9F6]/60 text-sm text-[#536765] space-y-2">
              <p className="font-semibold text-[#153B3A]">
                No verified community observations published yet.
              </p>
              <p>
                Submitted local delivery checks remain hidden until reviewed by an AURA moderator to remove accidental personal details and confirm geographic context.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {verifiedVoices.map((cv) => (
                <article
                  key={cv.id}
                  className="border border-[#DCE8E2] rounded-xl p-5 bg-white space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 font-mono">
                      <button
                        type="button"
                        onClick={() => navigate(`/projects/${cv.projectId}`)}
                        className="font-semibold text-[#007F78] hover:underline cursor-pointer"
                      >
                        {cv.projectId}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#536765]">
                        {cv.unionOrArea}, {cv.district}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#F4F9F6] border border-[#42B86B] text-[#007F78] font-mono font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {cv.deliveredAsStated} ({cv.rating}/5)
                      </span>
                    </span>
                  </div>
                  <p className="text-sm text-[#153B3A] leading-relaxed">{cv.feedback}</p>
                  {cv.moderatorNotes && (
                    <p className="text-xs text-[#007F78] bg-[#F4F9F6] px-3 py-2 rounded border border-[#DCE8E2]">
                      <strong>Moderator Note:</strong> {cv.moderatorNotes}
                    </p>
                  )}
                  <p className="text-[11px] font-mono text-[#536765]">
                    Logged {cv.createdAt.slice(0, 10)} · Zero reporter PII stored
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
