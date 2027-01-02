import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  Campaign,
  HeroSlide,
  ImpactIndicator,
  ProgramPopupConfig,
  Project,
  ProjectActivity,
  ProjectStatus,
  ProjectUpdate,
  UploadedFileItem,
  WorkflowStatus,
} from '../../shared/types';
import { formatCurrencyBdt } from '../../shared/auraLogic';
import { useApp } from '../../context/AppContext';
import { MediaPickerField } from './MediaPickerField';

export type AdminFetchFn = (url: string, options?: RequestInit) => Promise<unknown>;
export type UploadFileFn = (file: File, kind: 'image' | 'pdf') => Promise<UploadedFileItem>;

interface SharedTabProps {
  adminFetch: AdminFetchFn;
  onUploadFile: UploadFileFn;
  uploads: UploadedFileItem[];
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}

/* ============================================================================
 * 1. STARTUP PROGRAM HIGHLIGHT POPUP TAB
 * ========================================================================== */
export function PopupTab({
  popup,
  projects,
  adminFetch,
  onUploadFile,
  uploads,
  setStatusMsg,
  setErrMsg,
}: SharedTabProps & { popup: ProgramPopupConfig; projects: Project[] }) {
  const { resetPopupDismissal, openProgramPopup } = useApp();
  const [form, setForm] = useState<ProgramPopupConfig>(popup);
  useEffect(() => {
    setForm(popup);
  }, [popup]);

  const loadFromProject = (projectId: string) => {
    const p = projects.find((item) => item.projectId === projectId);
    if (!p) return;
    setForm((prev) => ({
      ...prev,
      projectId: p.projectId,
      titleEn: p.titleEn,
      titleBn: p.titleBn,
      programPeriod: `${p.startDate} – ${p.endDate} · ${p.location}`,
      descriptionEn: p.shortDescriptionEn,
      descriptionBn: p.shortDescriptionBn,
      imageUrl: p.imageUrl,
      primaryCtaHref: `/projects/${p.projectId}`,
      secondaryCtaHref: `/donate?project=${p.projectId}`,
    }));
  };

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await adminFetch('/api/admin/popup', {
            method: 'PUT',
            body: JSON.stringify(form),
          });
          try {
            window.sessionStorage.removeItem('aura_program_popup_dismissed');
          } catch {
            // ignore
          }
          resetPopupDismissal();
          setStatusMsg('Startup Program Highlight Popup updated. Visitors opening the site will see this program announcement.');
        } catch (err) {
          setErrMsg(err instanceof Error ? err.message : 'Could not update startup popup.');
        }
      }}
      className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE8E2] pb-4">
        <div>
          <h2 className="font-serif text-2xl text-[#153B3A]">Site Startup Program Popup</h2>
          <p className="text-xs text-[#536765] mt-1">
            Shown automatically when visitors open the website. Update active program details, image, or toggle visibility anytime.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#153B3A] cursor-pointer">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
            className="w-4 h-4 accent-[#007F78]"
          />
          <span>Show Popup on Site Open</span>
        </label>
      </div>

      <div className="bg-[#F4F9F6] border border-[#DCE8E2] rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#153B3A]">
          <strong>Quick Fill from Registered Project:</strong> Load title, photo, period, and links automatically.
        </div>
        <select
          aria-label="Load popup from existing project"
          value={form.projectId}
          onChange={(e) => loadFromProject(e.target.value)}
          className="px-3 py-1.5 text-xs border border-[#DCE8E2] rounded bg-white text-[#153B3A]"
        >
          <option value="">Select project to auto-fill...</option>
          {projects.map((p) => (
            <option key={p.projectId} value={p.projectId}>
              {p.projectId} — {p.titleEn}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pop-badge-en" className="block text-xs font-semibold mb-1">Badge (English)</label>
          <input
            id="pop-badge-en"
            value={form.badgeEn}
            onChange={(e) => setForm({ ...form, badgeEn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-badge-bn" className="block text-xs font-semibold mb-1">Badge (Bangla)</label>
          <input
            id="pop-badge-bn"
            value={form.badgeBn}
            onChange={(e) => setForm({ ...form, badgeBn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-title-en" className="block text-xs font-semibold mb-1">Program Title (English) *</label>
          <input
            id="pop-title-en"
            required
            value={form.titleEn}
            onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-title-bn" className="block text-xs font-semibold mb-1">Program Title (Bangla)</label>
          <input
            id="pop-title-bn"
            value={form.titleBn}
            onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-period" className="block text-xs font-semibold mb-1">Program Period &amp; Location</label>
          <input
            id="pop-period"
            value={form.programPeriod}
            onChange={(e) => setForm({ ...form, programPeriod: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-projid" className="block text-xs font-semibold mb-1">Linked Project ID</label>
          <input
            id="pop-projid"
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md font-mono"
          />
        </div>
      </div>

      <MediaPickerField
        id="pop-image"
        label="Popup Feature Photo"
        kind="image"
        value={form.imageUrl}
        uploads={uploads}
        onUploadFile={onUploadFile}
        onChange={(url) => setForm({ ...form, imageUrl: url })}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pop-desc-en" className="block text-xs font-semibold mb-1">Program Description (English)</label>
          <textarea
            id="pop-desc-en"
            rows={3}
            value={form.descriptionEn}
            onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-desc-bn" className="block text-xs font-semibold mb-1">Program Description (Bangla)</label>
          <textarea
            id="pop-desc-bn"
            rows={3}
            value={form.descriptionBn}
            onChange={(e) => setForm({ ...form, descriptionBn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="pop-cta1-en" className="block text-xs font-semibold mb-1">Primary Button (EN)</label>
          <input
            id="pop-cta1-en"
            value={form.primaryCtaLabelEn}
            onChange={(e) => setForm({ ...form, primaryCtaLabelEn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-cta1-bn" className="block text-xs font-semibold mb-1">Primary Button (BN)</label>
          <input
            id="pop-cta1-bn"
            value={form.primaryCtaLabelBn}
            onChange={(e) => setForm({ ...form, primaryCtaLabelBn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-cta1-href" className="block text-xs font-semibold mb-1">Primary Link</label>
          <input
            id="pop-cta1-href"
            value={form.primaryCtaHref}
            onChange={(e) => setForm({ ...form, primaryCtaHref: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-cta2-en" className="block text-xs font-semibold mb-1">Secondary Button (EN)</label>
          <input
            id="pop-cta2-en"
            value={form.secondaryCtaLabelEn}
            onChange={(e) => setForm({ ...form, secondaryCtaLabelEn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-cta2-bn" className="block text-xs font-semibold mb-1">Secondary Button (BN)</label>
          <input
            id="pop-cta2-bn"
            value={form.secondaryCtaLabelBn}
            onChange={(e) => setForm({ ...form, secondaryCtaLabelBn: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="pop-cta2-href" className="block text-xs font-semibold mb-1">Secondary Link</label>
          <input
            id="pop-cta2-href"
            value={form.secondaryCtaHref}
            onChange={(e) => setForm({ ...form, secondaryCtaHref: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
      </div>

      {/* NEW EVENT POPUP SEGMENT */}
      <div className="pt-5 border-t border-[#DCE8E2] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl text-[#153B3A]">New Event Segment (Popup Event Card)</h3>
            <p className="text-xs text-[#536765]">
              Announce a new public event, workshop, or community gathering inside its own tab on the startup popup.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#153B3A] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.eventEnabled)}
                onChange={(e) => setForm({ ...form, eventEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#007F78]"
              />
              <span>Show New Event Segment</span>
            </label>
            <select
              aria-label="Default popup tab"
              value={form.defaultSegment || 'event'}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultSegment: e.target.value === 'program' ? 'program' : 'event',
                })
              }
              className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded bg-white text-[#153B3A]"
            >
              <option value="event">Open on New Event First</option>
              <option value="program">Open on Active Program First</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pop-ev-badge-en" className="block text-xs font-semibold mb-1">Event Badge (English)</label>
            <input
              id="pop-ev-badge-en"
              value={form.eventBadgeEn || ''}
              onChange={(e) => setForm({ ...form, eventBadgeEn: e.target.value })}
              placeholder="e.g. New Upcoming Event"
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-badge-bn" className="block text-xs font-semibold mb-1">Event Badge (Bangla)</label>
            <input
              id="pop-ev-badge-bn"
              value={form.eventBadgeBn || ''}
              onChange={(e) => setForm({ ...form, eventBadgeBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-title-en" className="block text-xs font-semibold mb-1">Event Title (English)</label>
            <input
              id="pop-ev-title-en"
              value={form.eventTitleEn || ''}
              onChange={(e) => setForm({ ...form, eventTitleEn: e.target.value })}
              placeholder="e.g. Community Open Day: Rights & Learning"
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-title-bn" className="block text-xs font-semibold mb-1">Event Title (Bangla)</label>
            <input
              id="pop-ev-title-bn"
              value={form.eventTitleBn || ''}
              onChange={(e) => setForm({ ...form, eventTitleBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-date" className="block text-xs font-semibold mb-1">Event Date</label>
            <input
              id="pop-ev-date"
              value={form.eventDate || ''}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              placeholder="e.g. January 24, 2027"
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-time" className="block text-xs font-semibold mb-1">Event Time</label>
            <input
              id="pop-ev-time"
              value={form.eventTime || ''}
              onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
              placeholder="e.g. 10:00 AM – 1:00 PM"
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-venue-en" className="block text-xs font-semibold mb-1">Event Venue (English)</label>
            <input
              id="pop-ev-venue-en"
              value={form.eventVenueEn || ''}
              onChange={(e) => setForm({ ...form, eventVenueEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-venue-bn" className="block text-xs font-semibold mb-1">Event Venue (Bangla)</label>
            <input
              id="pop-ev-venue-bn"
              value={form.eventVenueBn || ''}
              onChange={(e) => setForm({ ...form, eventVenueBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-desc-en" className="block text-xs font-semibold mb-1">Short Event Summary (English)</label>
            <textarea
              id="pop-ev-desc-en"
              rows={2}
              value={form.eventSummaryEn || ''}
              onChange={(e) => setForm({ ...form, eventSummaryEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-desc-bn" className="block text-xs font-semibold mb-1">Short Event Summary (Bangla)</label>
            <textarea
              id="pop-ev-desc-bn"
              rows={2}
              value={form.eventSummaryBn || ''}
              onChange={(e) => setForm({ ...form, eventSummaryBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pop-ev-cta-en" className="block text-xs font-semibold mb-1">Event Button (EN)</label>
            <input
              id="pop-ev-cta-en"
              value={form.eventCtaLabelEn || ''}
              onChange={(e) => setForm({ ...form, eventCtaLabelEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-cta-bn" className="block text-xs font-semibold mb-1">Event Button (BN)</label>
            <input
              id="pop-ev-cta-bn"
              value={form.eventCtaLabelBn || ''}
              onChange={(e) => setForm({ ...form, eventCtaLabelBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pop-ev-href" className="block text-xs font-semibold mb-1">Event Action Link</label>
            <input
              id="pop-ev-href"
              value={form.eventCtaHref || ''}
              onChange={(e) => setForm({ ...form, eventCtaHref: e.target.value })}
              placeholder="/get-involved#forms"
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          Save &amp; Update Startup Popup
        </button>
        <button
          type="button"
          onClick={() => openProgramPopup(form.defaultSegment || 'event')}
          className="px-4 py-2.5 text-xs font-semibold text-[#153B3A] bg-[#F4F9F6] hover:bg-[#E7F2EC] border border-[#DCE8E2] rounded-md cursor-pointer"
        >
          Preview Live Popup
        </button>
      </div>
    </form>
  );
}

/* ============================================================================
 * 2. HERO SLIDER CMS TAB (FULL CREATE / EDIT / DELETE + PHOTO UPLOAD)
 * ========================================================================== */
const EMPTY_HERO_FORM = {
  id: '',
  headingEn: '',
  headingBn: '',
  descriptionEn: '',
  descriptionBn: '',
  imageUrl: '/src/assets/images/hero_community_education_1795800126023.jpg',
  imagePosition: 'center' as 'center' | 'top' | 'bottom',
  theme: 'Verified Field Activity',
  primaryCtaLabelEn: 'Explore Projects',
  primaryCtaLabelBn: 'প্রকল্পসমূহ দেখুন',
  primaryCtaHref: '/projects',
  secondaryCtaLabelEn: 'Support Action',
  secondaryCtaLabelBn: 'সহায়তা করুন',
  secondaryCtaHref: '/donate',
  textAlignment: 'left' as 'left' | 'center',
  overlayIntensity: 0.6,
  startDate: '2026-11-27',
  endDate: '2027-12-31',
  displayOrder: 4,
  status: 'Published' as WorkflowStatus,
  photoPlace: 'Dhaka, Bangladesh',
  photoDate: new Date().toISOString().slice(0, 10),
  consentRecorded: false,
  isIllustration: false,
};

export function HeroTab({
  slides,
  adminFetch,
  onUploadFile,
  uploads,
  setStatusMsg,
  setErrMsg,
}: SharedTabProps & { slides: HeroSlide[] }) {
  const [heroForm, setHeroForm] = useState(EMPTY_HERO_FORM);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">Configured Hero Slides</h2>
          <button
            type="button"
            onClick={() => {
              setHeroForm(EMPTY_HERO_FORM);
              formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
          >
            + New Slide
          </button>
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {slides.map((s) => (
            <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="space-y-0.5">
                <div className="font-semibold text-[#153B3A]">{s.headingEn}</div>
                <div className="text-xs text-[#536765]">
                  Order #{s.displayOrder} · {s.status} · Window: {s.startDate || 'Any'} → {s.endDate || 'Open'}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setHeroForm({
                      id: s.id,
                      headingEn: s.headingEn,
                      headingBn: s.headingBn,
                      descriptionEn: s.descriptionEn,
                      descriptionBn: s.descriptionBn,
                      imageUrl: s.imageUrl,
                      imagePosition: s.imagePosition,
                      theme: s.theme,
                      primaryCtaLabelEn: s.primaryCtaLabelEn,
                      primaryCtaLabelBn: s.primaryCtaLabelBn,
                      primaryCtaHref: s.primaryCtaHref,
                      secondaryCtaLabelEn: s.secondaryCtaLabelEn,
                      secondaryCtaLabelBn: s.secondaryCtaLabelBn,
                      secondaryCtaHref: s.secondaryCtaHref,
                      textAlignment: s.textAlignment,
                      overlayIntensity: s.overlayIntensity,
                      startDate: s.startDate,
                      endDate: s.endDate,
                      displayOrder: s.displayOrder,
                      status: s.status,
                      photoPlace: s.photoPlace || 'Bangladesh',
                      photoDate: s.photoDate || '',
                      consentRecorded: Boolean(s.consentRecorded),
                      isIllustration: Boolean(s.isIllustration),
                    });
                    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/hero-slides/${encodeURIComponent(s.id)}`, {
                        method: 'DELETE',
                      });
                      setStatusMsg(`Removed hero slide ${s.id}.`);
                      if (heroForm.id === s.id) setHeroForm(EMPTY_HERO_FORM);
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
                    }
                  }}
                  className="text-red-700 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form
        ref={formRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/hero-slides', {
              method: 'POST',
              body: JSON.stringify(heroForm),
            });
            setStatusMsg(
              heroForm.id
                ? `Updated hero slide ${heroForm.id}.`
                : 'Added and saved new hero slide.',
            );
            setHeroForm(EMPTY_HERO_FORM);
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${heroForm.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {heroForm.id ? `Edit Hero Slide (${heroForm.id})` : 'Add New Hero Slide'}
          </h3>
          {heroForm.id && (
            <button
              type="button"
              onClick={() => setHeroForm(EMPTY_HERO_FORM)}
              className="text-xs text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="hero-head-en" className="block text-xs font-semibold mb-1">Heading (English) *</label>
            <input
              id="hero-head-en"
              required
              value={heroForm.headingEn}
              onChange={(e) => setHeroForm({ ...heroForm, headingEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-head-bn" className="block text-xs font-semibold mb-1">Heading (Bangla)</label>
            <input
              id="hero-head-bn"
              value={heroForm.headingBn}
              onChange={(e) => setHeroForm({ ...heroForm, headingBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="hero-desc-en" className="block text-xs font-semibold mb-1">Description (English)</label>
            <textarea
              id="hero-desc-en"
              rows={2}
              value={heroForm.descriptionEn}
              onChange={(e) => setHeroForm({ ...heroForm, descriptionEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-desc-bn" className="block text-xs font-semibold mb-1">Description (Bangla)</label>
            <textarea
              id="hero-desc-bn"
              rows={2}
              value={heroForm.descriptionBn}
              onChange={(e) => setHeroForm({ ...heroForm, descriptionBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <MediaPickerField
          id="hero-img"
          label="Slide Photo"
          kind="image"
          value={heroForm.imageUrl}
          uploads={uploads}
          onUploadFile={onUploadFile}
          onChange={(url) => setHeroForm({ ...heroForm, imageUrl: url })}
        />

        <div className="p-3.5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md space-y-3">
          <div className="text-xs font-semibold text-[#153B3A]">Photo Consent &amp; Attribution Policy (Required to Publish)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              placeholder="Photo Place (e.g. Gazipur Sadar)"
              value={heroForm.photoPlace}
              onChange={(e) => setHeroForm({ ...heroForm, photoPlace: e.target.value })}
              className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
            />
            <input
              type="date"
              aria-label="Photo Date"
              value={heroForm.photoDate}
              onChange={(e) => setHeroForm({ ...heroForm, photoDate: e.target.value })}
              className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#153B3A]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={heroForm.consentRecorded}
                onChange={(e) => setHeroForm({ ...heroForm, consentRecorded: e.target.checked })}
                className="w-4 h-4 accent-[#007F78]"
              />
              <span>Consent recorded</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={heroForm.isIllustration}
                onChange={(e) => setHeroForm({ ...heroForm, isIllustration: e.target.checked })}
                className="w-4 h-4 accent-[#007F78]"
              />
              <span>Illustrative image (badge as &ldquo;Illustration&rdquo;)</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label htmlFor="hero-cta1" className="block text-xs font-semibold mb-1">Primary CTA Label</label>
            <input
              id="hero-cta1"
              value={heroForm.primaryCtaLabelEn}
              onChange={(e) => setHeroForm({ ...heroForm, primaryCtaLabelEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-cta1-href" className="block text-xs font-semibold mb-1">Primary CTA Link</label>
            <input
              id="hero-cta1-href"
              value={heroForm.primaryCtaHref}
              onChange={(e) => setHeroForm({ ...heroForm, primaryCtaHref: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-cta2" className="block text-xs font-semibold mb-1">Secondary CTA Label</label>
            <input
              id="hero-cta2"
              value={heroForm.secondaryCtaLabelEn}
              onChange={(e) => setHeroForm({ ...heroForm, secondaryCtaLabelEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-cta2-href" className="block text-xs font-semibold mb-1">Secondary CTA Link</label>
            <input
              id="hero-cta2-href"
              value={heroForm.secondaryCtaHref}
              onChange={(e) => setHeroForm({ ...heroForm, secondaryCtaHref: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label htmlFor="hero-start" className="block text-xs font-semibold mb-1">Start Date</label>
            <input
              id="hero-start"
              type="date"
              value={heroForm.startDate}
              onChange={(e) => setHeroForm({ ...heroForm, startDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-end" className="block text-xs font-semibold mb-1">End Date</label>
            <input
              id="hero-end"
              type="date"
              value={heroForm.endDate}
              onChange={(e) => setHeroForm({ ...heroForm, endDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-order" className="block text-xs font-semibold mb-1">Display Order</label>
            <input
              id="hero-order"
              type="number"
              min={1}
              value={heroForm.displayOrder}
              onChange={(e) => setHeroForm({ ...heroForm, displayOrder: Number(e.target.value) || 1 })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="hero-status" className="block text-xs font-semibold mb-1">Status</label>
            <select
              id="hero-status"
              value={heroForm.status}
              onChange={(e) => setHeroForm({ ...heroForm, status: e.target.value as WorkflowStatus })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            >
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Scheduled">Scheduled</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          {heroForm.id ? 'Update Hero Slide' : 'Save Hero Slide'}
        </button>
      </form>
    </div>
  );
}

/* ============================================================================
 * 3. PROJECTS + MILESTONES + 8-POINT PROJECT UPDATES TAB
 * ========================================================================== */
const PROGRAM_AREAS = [
  'Education, Literacy & Knowledge',
  'Environment & Climate Justice',
  'Healthcare & Community Wellbeing',
  'Youth Empowerment & Digital Innovation',
  'Human Rights & Legal Aid',
  'Women & Cooperative Livelihoods',
  'Disaster Relief & Resilience',
  'Civic Accountability & Transparency',
];

function createEmptyProjectForm(): {
  projectId: string;
  titleEn: string;
  titleBn: string;
  programArea: string;
  status: ProjectStatus;
  featured: boolean;
  acceptsDonations: boolean;
  zakatEligible: boolean;
  location: string;
  district: string;
  startDate: string;
  endDate: string;
  shortDescriptionEn: string;
  shortDescriptionBn: string;
  problemStatement: string;
  objectivesText: string;
  targetBeneficiaries: string;
  projectManager: string;
  implementingPartners: string;
  fundingSources: string;
  approvedBudgetBdt: number;
  fundingReceivedBdt: number;
  fundingCommittedBdt: number;
  fundingTransferredBdt: number;
  expenditureBdt: number;
  evaluationResults: string;
  imageUrl: string;
  photoPlace: string;
  photoDate: string;
  consentRecorded: boolean;
  isIllustration: boolean;
  activities: ProjectActivity[];
} {
  return {
    projectId: '',
    titleEn: '',
    titleBn: '',
    programArea: PROGRAM_AREAS[0],
    status: 'Planned',
    featured: true,
    acceptsDonations: true,
    zakatEligible: true,
    location: '',
    district: 'Dhaka',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '2027-12-31',
    shortDescriptionEn: '',
    shortDescriptionBn: '',
    problemStatement: '',
    objectivesText: '',
    targetBeneficiaries: '',
    projectManager: 'Program Management Desk',
    implementingPartners: 'Local Community Committees',
    fundingSources: 'Community Fundraising & Institutional Grants',
    approvedBudgetBdt: 0,
    fundingReceivedBdt: 0,
    fundingCommittedBdt: 0,
    fundingTransferredBdt: 0,
    expenditureBdt: 0,
    evaluationResults: 'Baseline evaluation pending.',
    imageUrl: '/src/assets/images/hero_community_education_1795800126023.jpg',
    photoPlace: 'Bangladesh',
    photoDate: new Date().toISOString().slice(0, 10),
    consentRecorded: false,
    isIllustration: false,
    activities: [],
  };
}

export function ProjectsAndUpdatesTab({
  projects,
  updates,
  adminFetch,
  onUploadFile,
  uploads,
  setStatusMsg,
  setErrMsg,
}: SharedTabProps & { projects: Project[]; updates: ProjectUpdate[] }) {
  const [projForm, setProjForm] = useState(createEmptyProjectForm);
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('2027-06-30');
  const projFormRef = useRef<HTMLFormElement>(null);
  const updateFormRef = useRef<HTMLFormElement>(null);

  const [updateForm, setUpdateForm] = useState({
    id: '',
    projectId: projects[0]?.projectId || 'AURA-EDU-2027-001',
    title: '',
    whatHappened: '',
    whereHappened: '',
    whoParticipated: '',
    objective: '',
    achieved: '',
    evidence: '',
    nextSteps: '',
    imageUrl: '',
  });

  const startEditProject = (p: Project) => {
    setEditingProjId(p.projectId);
    setProjForm({
      projectId: p.projectId,
      titleEn: p.titleEn,
      titleBn: p.titleBn,
      programArea: p.programArea,
      status: p.status,
      featured: p.featured,
      acceptsDonations: p.acceptsDonations,
      zakatEligible: p.zakatEligible !== false,
      location: p.location,
      district: p.district,
      startDate: p.startDate,
      endDate: p.endDate,
      shortDescriptionEn: p.shortDescriptionEn,
      shortDescriptionBn: p.shortDescriptionBn,
      problemStatement: p.problemStatement,
      objectivesText: p.objectives.join('\n'),
      targetBeneficiaries: p.targetBeneficiaries,
      projectManager: p.projectManager,
      implementingPartners: p.implementingPartners,
      fundingSources: p.fundingSources,
      approvedBudgetBdt: p.approvedBudgetBdt,
      fundingReceivedBdt: p.fundingReceivedBdt,
      fundingCommittedBdt: p.fundingCommittedBdt,
      fundingTransferredBdt: p.fundingTransferredBdt,
      expenditureBdt: p.expenditureBdt,
      evaluationResults: p.evaluationResults,
      imageUrl: p.imageUrl,
      photoPlace: p.photoPlace || p.district,
      photoDate: p.photoDate || '',
      consentRecorded: Boolean(p.consentRecorded),
      isIllustration: Boolean(p.isIllustration),
      activities: p.activities || [],
    });
    setTimeout(() => projFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  };

  return (
    <div className="space-y-8">
      {/* Existing Projects List */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">Registered Projects ({projects.length})</h2>
          <button
            type="button"
            onClick={() => {
              setEditingProjId(null);
              setProjForm(createEmptyProjectForm());
            }}
            className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
          >
            + Create New Project
          </button>
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {projects.map((p) => (
            <div key={p.projectId} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="space-y-0.5">
                <div className="font-semibold text-[#153B3A]">
                  <span className="font-mono text-[#007F78] mr-2">{p.projectId}</span>
                  {p.titleEn}
                </div>
                <div className="text-xs text-[#536765]">
                  {p.status} · {p.district} · Budget: {formatCurrencyBdt(p.approvedBudgetBdt)} · Received: {formatCurrencyBdt(p.fundingReceivedBdt)}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => startEditProject(p)}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/projects/${encodeURIComponent(p.projectId)}`, {
                        method: 'DELETE',
                      });
                      setStatusMsg(`Deleted project ${p.projectId}.`);
                      if (editingProjId === p.projectId) {
                        setEditingProjId(null);
                        setProjForm(createEmptyProjectForm());
                      }
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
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

      {/* Create / Edit Project Form */}
      <form
        ref={projFormRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const payload = {
              ...projForm,
              objectives: projForm.objectivesText
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            };
            await adminFetch('/api/admin/projects', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            setStatusMsg(`Saved project ${projForm.projectId.toUpperCase()}.`);
            setEditingProjId(null);
            setProjForm(createEmptyProjectForm());
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Could not save project.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-5 ${editingProjId ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {editingProjId ? `Edit Project (${editingProjId})` : 'Create New Project'}
          </h3>
          {editingProjId && (
            <button
              type="button"
              onClick={() => {
                setEditingProjId(null);
                setProjForm(createEmptyProjectForm());
              }}
              className="text-xs text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prj-id" className="block text-xs font-semibold mb-1">Project ID (AURA-XXX-YYYY-NNN) *</label>
            <input
              id="prj-id"
              required
              disabled={Boolean(editingProjId)}
              placeholder="AURA-EDU-2027-005"
              value={projForm.projectId}
              onChange={(e) => setProjForm({ ...projForm, projectId: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md font-mono disabled:bg-[#F4F9F6]"
            />
          </div>
          <div>
            <label htmlFor="prj-area" className="block text-xs font-semibold mb-1">Program Area</label>
            <select
              id="prj-area"
              value={projForm.programArea}
              onChange={(e) => setProjForm({ ...projForm, programArea: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            >
              {PROGRAM_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prj-status" className="block text-xs font-semibold mb-1">Status</label>
            <select
              id="prj-status"
              value={projForm.status}
              onChange={(e) => setProjForm({ ...projForm, status: e.target.value as ProjectStatus })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            >
              {['Planned', 'Fundraising', 'Approved', 'Active', 'On Hold', 'Completed', 'Cancelled'].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prj-title-en" className="block text-xs font-semibold mb-1">Title (English) *</label>
            <input
              id="prj-title-en"
              required
              value={projForm.titleEn}
              onChange={(e) => setProjForm({ ...projForm, titleEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-title-bn" className="block text-xs font-semibold mb-1">Title (Bangla)</label>
            <input
              id="prj-title-bn"
              value={projForm.titleBn}
              onChange={(e) => setProjForm({ ...projForm, titleBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-loc" className="block text-xs font-semibold mb-1">Location</label>
            <input
              id="prj-loc"
              value={projForm.location}
              onChange={(e) => setProjForm({ ...projForm, location: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-dist" className="block text-xs font-semibold mb-1">District</label>
            <input
              id="prj-dist"
              value={projForm.district}
              onChange={(e) => setProjForm({ ...projForm, district: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-start" className="block text-xs font-semibold mb-1">Start Date</label>
            <input
              id="prj-start"
              type="date"
              value={projForm.startDate}
              onChange={(e) => setProjForm({ ...projForm, startDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-end" className="block text-xs font-semibold mb-1">End Date</label>
            <input
              id="prj-end"
              type="date"
              value={projForm.endDate}
              onChange={(e) => setProjForm({ ...projForm, endDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <MediaPickerField
          id="prj-image"
          label="Project Cover Photo"
          kind="image"
          value={projForm.imageUrl}
          uploads={uploads}
          onUploadFile={onUploadFile}
          onChange={(url) => setProjForm({ ...projForm, imageUrl: url })}
        />

        <div className="p-3.5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md space-y-3">
          <div className="text-xs font-semibold text-[#153B3A]">Project Photo Consent &amp; Attribution Policy</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              placeholder="Photo Place"
              value={projForm.photoPlace}
              onChange={(e) => setProjForm({ ...projForm, photoPlace: e.target.value })}
              className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
            />
            <input
              type="date"
              aria-label="Project Photo Date"
              value={projForm.photoDate}
              onChange={(e) => setProjForm({ ...projForm, photoDate: e.target.value })}
              className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#153B3A]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={projForm.consentRecorded}
                onChange={(e) => setProjForm({ ...projForm, consentRecorded: e.target.checked })}
                className="w-4 h-4 accent-[#007F78]"
              />
              <span>Consent recorded</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={projForm.isIllustration}
                onChange={(e) => setProjForm({ ...projForm, isIllustration: e.target.checked })}
                className="w-4 h-4 accent-[#007F78]"
              />
              <span>Illustrative image (badge as &ldquo;Illustration&rdquo;)</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prj-short-en" className="block text-xs font-semibold mb-1">Short Description (English)</label>
            <textarea
              id="prj-short-en"
              rows={2}
              value={projForm.shortDescriptionEn}
              onChange={(e) => setProjForm({ ...projForm, shortDescriptionEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-short-bn" className="block text-xs font-semibold mb-1">Short Description (Bangla)</label>
            <textarea
              id="prj-short-bn"
              rows={2}
              value={projForm.shortDescriptionBn}
              onChange={(e) => setProjForm({ ...projForm, shortDescriptionBn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prj-prob" className="block text-xs font-semibold mb-1">Problem Statement</label>
            <textarea
              id="prj-prob"
              rows={3}
              value={projForm.problemStatement}
              onChange={(e) => setProjForm({ ...projForm, problemStatement: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-objs" className="block text-xs font-semibold mb-1">Objectives (one per line)</label>
            <textarea
              id="prj-objs"
              rows={3}
              value={projForm.objectivesText}
              onChange={(e) => setProjForm({ ...projForm, objectivesText: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prj-ben" className="block text-xs font-semibold mb-1">Target Beneficiaries</label>
            <input
              id="prj-ben"
              value={projForm.targetBeneficiaries}
              onChange={(e) => setProjForm({ ...projForm, targetBeneficiaries: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-mgr" className="block text-xs font-semibold mb-1">Project Manager</label>
            <input
              id="prj-mgr"
              value={projForm.projectManager}
              onChange={(e) => setProjForm({ ...projForm, projectManager: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-partners" className="block text-xs font-semibold mb-1">Implementing Partners</label>
            <input
              id="prj-partners"
              value={projForm.implementingPartners}
              onChange={(e) => setProjForm({ ...projForm, implementingPartners: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-sources" className="block text-xs font-semibold mb-1">Funding Sources</label>
            <input
              id="prj-sources"
              value={projForm.fundingSources}
              onChange={(e) => setProjForm({ ...projForm, fundingSources: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label htmlFor="prj-b-app" className="block text-xs font-semibold mb-1">Approved Budget (BDT)</label>
            <input
              id="prj-b-app"
              type="number"
              min={0}
              value={projForm.approvedBudgetBdt}
              onChange={(e) => setProjForm({ ...projForm, approvedBudgetBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-b-rec" className="block text-xs font-semibold mb-1">Funds Received (BDT)</label>
            <input
              id="prj-b-rec"
              type="number"
              min={0}
              value={projForm.fundingReceivedBdt}
              onChange={(e) => setProjForm({ ...projForm, fundingReceivedBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-b-com" className="block text-xs font-semibold mb-1">Committed (BDT)</label>
            <input
              id="prj-b-com"
              type="number"
              min={0}
              value={projForm.fundingCommittedBdt}
              onChange={(e) => setProjForm({ ...projForm, fundingCommittedBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-b-trn" className="block text-xs font-semibold mb-1">Transferred (BDT)</label>
            <input
              id="prj-b-trn"
              type="number"
              min={0}
              value={projForm.fundingTransferredBdt}
              onChange={(e) => setProjForm({ ...projForm, fundingTransferredBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prj-b-exp" className="block text-xs font-semibold mb-1">Expenditure (BDT)</label>
            <input
              id="prj-b-exp"
              type="number"
              min={0}
              value={projForm.expenditureBdt}
              onChange={(e) => setProjForm({ ...projForm, expenditureBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        {/* Milestones Editor */}
        <div className="border border-[#DCE8E2] rounded-md p-4 space-y-3 bg-[#F4F9F6]/60">
          <div className="text-xs font-semibold text-[#153B3A]">Activity Timeline &amp; Milestones</div>
          {projForm.activities.length > 0 && (
            <div className="space-y-2">
              {projForm.activities.map((act, idx) => (
                <div key={act.id} className="flex flex-wrap items-center gap-2 bg-white p-2 rounded border border-[#DCE8E2]">
                  <input
                    type="checkbox"
                    checked={act.completed}
                    aria-label={`Completed ${act.title}`}
                    onChange={(e) => {
                      const next = [...projForm.activities];
                      next[idx] = { ...act, completed: e.target.checked };
                      setProjForm({ ...projForm, activities: next });
                    }}
                    className="w-4 h-4 accent-[#007F78]"
                  />
                  <input
                    value={act.title}
                    onChange={(e) => {
                      const next = [...projForm.activities];
                      next[idx] = { ...act, title: e.target.value };
                      setProjForm({ ...projForm, activities: next });
                    }}
                    className="flex-1 min-w-[180px] px-2 py-1 text-xs border border-[#DCE8E2] rounded"
                  />
                  <input
                    type="date"
                    value={act.targetDate}
                    onChange={(e) => {
                      const next = [...projForm.activities];
                      next[idx] = { ...act, targetDate: e.target.value };
                      setProjForm({ ...projForm, activities: next });
                    }}
                    className="px-2 py-1 text-xs border border-[#DCE8E2] rounded"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProjForm({
                        ...projForm,
                        activities: projForm.activities.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-red-700 p-1 hover:bg-red-50 rounded cursor-pointer"
                    aria-label="Remove milestone"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              placeholder="New milestone title..."
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
            />
            <input
              type="date"
              value={newMilestoneDate}
              onChange={(e) => setNewMilestoneDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded"
            />
            <button
              type="button"
              onClick={() => {
                if (!newMilestoneTitle.trim()) return;
                setProjForm({
                  ...projForm,
                  activities: [
                    ...projForm.activities,
                    {
                      id: `act-${Date.now().toString(36)}`,
                      title: newMilestoneTitle.trim(),
                      completed: false,
                      targetDate: newMilestoneDate || '2027-06-30',
                    },
                  ],
                });
                setNewMilestoneTitle('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#007F78] bg-white border border-[#DCE8E2] rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Milestone</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-[#153B3A]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={projForm.featured}
              onChange={(e) => setProjForm({ ...projForm, featured: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Featured on Homepage</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={projForm.acceptsDonations}
              onChange={(e) => setProjForm({ ...projForm, acceptsDonations: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Accepts Direct Donations</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={projForm.zakatEligible}
              onChange={(e) => setProjForm({ ...projForm, zakatEligible: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Zakat-Eligible Project</span>
          </label>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          {editingProjId ? 'Save Project Changes' : 'Create Project'}
        </button>
      </form>

      {/* 8-Point Official Project Updates List + Form */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">Published 8-Point Field Updates ({updates.length})</h3>
          {updateForm.id && (
            <button
              type="button"
              onClick={() =>
                setUpdateForm({
                  id: '',
                  projectId: projects[0]?.projectId || 'AURA-EDU-2027-001',
                  title: '',
                  whatHappened: '',
                  whereHappened: '',
                  whoParticipated: '',
                  objective: '',
                  achieved: '',
                  evidence: '',
                  nextSteps: '',
                  imageUrl: '',
                })
              }
              className="text-xs text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {updates.map((u) => (
            <div key={u.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div>
                <div className="font-semibold text-[#153B3A]">{u.title}</div>
                <div className="text-xs text-[#536765]">
                  {u.projectId} · {u.publishedAt} · {u.whereHappened}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setUpdateForm({
                      id: u.id,
                      projectId: u.projectId,
                      title: u.title,
                      whatHappened: u.whatHappened,
                      whereHappened: u.whereHappened,
                      whoParticipated: u.whoParticipated,
                      objective: u.objective,
                      achieved: u.achieved,
                      evidence: u.evidence,
                      nextSteps: u.nextSteps,
                      imageUrl: u.imageUrl || '',
                    });
                    setTimeout(() => updateFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/project-updates/${encodeURIComponent(u.id)}`, {
                        method: 'DELETE',
                      });
                      setStatusMsg(`Deleted project update ${u.id}.`);
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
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

      <form
        ref={updateFormRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/project-updates', {
              method: 'POST',
              body: JSON.stringify(updateForm),
            });
            setStatusMsg(`Saved official 8-point update for ${updateForm.projectId}.`);
            setUpdateForm({
              id: '',
              projectId: projects[0]?.projectId || 'AURA-EDU-2027-001',
              title: '',
              whatHappened: '',
              whereHappened: '',
              whoParticipated: '',
              objective: '',
              achieved: '',
              evidence: '',
              nextSteps: '',
              imageUrl: '',
            });
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Failed to save update.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${updateForm.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <h3 className="font-serif text-xl text-[#153B3A]">
          {updateForm.id ? 'Edit 8-Point Project Update' : 'Publish 8-Point Official Project Update'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="upd-proj" className="block text-xs font-semibold mb-1">Target Project ID *</label>
            <select
              id="upd-proj"
              value={updateForm.projectId}
              onChange={(e) => setUpdateForm({ ...updateForm, projectId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            >
              {projects.map((p) => (
                <option key={p.projectId} value={p.projectId}>
                  {p.projectId} — {p.titleEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="upd-title" className="block text-xs font-semibold mb-1">Update Headline *</label>
            <input
              id="upd-title"
              required
              value={updateForm.title}
              onChange={(e) => setUpdateForm({ ...updateForm, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="upd-what" className="block text-xs font-semibold mb-1">1. What happened? *</label>
          <textarea
            id="upd-what"
            rows={2}
            required
            value={updateForm.whatHappened}
            onChange={(e) => setUpdateForm({ ...updateForm, whatHappened: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            placeholder="2. Where did it happen?"
            value={updateForm.whereHappened}
            onChange={(e) => setUpdateForm({ ...updateForm, whereHappened: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="3. Who participated? (Zero PII)"
            value={updateForm.whoParticipated}
            onChange={(e) => setUpdateForm({ ...updateForm, whoParticipated: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="4. Objective"
            value={updateForm.objective}
            onChange={(e) => setUpdateForm({ ...updateForm, objective: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="5. What was achieved?"
            value={updateForm.achieved}
            onChange={(e) => setUpdateForm({ ...updateForm, achieved: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="6. Supporting evidence"
            value={updateForm.evidence}
            onChange={(e) => setUpdateForm({ ...updateForm, evidence: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="7. What happens next?"
            value={updateForm.nextSteps}
            onChange={(e) => setUpdateForm({ ...updateForm, nextSteps: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <MediaPickerField
          id="upd-img"
          label="8. Field Photo (Optional)"
          kind="image"
          value={updateForm.imageUrl}
          uploads={uploads}
          onUploadFile={onUploadFile}
          onChange={(url) => setUpdateForm({ ...updateForm, imageUrl: url })}
        />
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          {updateForm.id ? 'Update Project Update' : 'Publish Project Update Live'}
        </button>
      </form>
    </div>
  );
}

/* ============================================================================
 * 4. CAMPAIGNS TAB
 * ========================================================================== */
const EMPTY_CAMPAIGN_FORM = {
  id: '',
  titleEn: '',
  titleBn: '',
  projectId: 'AURA-EDU-2027-001',
  objectiveEn: '',
  objectiveBn: '',
  fundingTargetBdt: 450000,
  fundsReceivedBdt: 0,
  fundsAllocatedBdt: 0,
  fundsUtilizedBdt: 0,
  deadline: '2027-06-30',
  isPriority: true,
  status: 'Published' as WorkflowStatus,
};

export function CampaignsTab({
  campaigns,
  projects,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  campaigns: Campaign[];
  projects: Project[];
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [form, setForm] = useState(EMPTY_CAMPAIGN_FORM);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">Fundraising Campaigns ({campaigns.length})</h2>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_CAMPAIGN_FORM);
              formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
          >
            + New Campaign
          </button>
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {campaigns.map((c) => (
            <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div>
                <div className="font-semibold text-[#153B3A]">{c.titleEn}</div>
                <div className="text-xs text-[#536765]">
                  {c.projectId} · Target: {formatCurrencyBdt(c.fundingTargetBdt)} · Received: {formatCurrencyBdt(c.fundsReceivedBdt)} · {c.status}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: c.id,
                      titleEn: c.titleEn,
                      titleBn: c.titleBn,
                      projectId: c.projectId,
                      objectiveEn: c.objectiveEn,
                      objectiveBn: c.objectiveBn,
                      fundingTargetBdt: c.fundingTargetBdt,
                      fundsReceivedBdt: c.fundsReceivedBdt,
                      fundsAllocatedBdt: c.fundsAllocatedBdt,
                      fundsUtilizedBdt: c.fundsUtilizedBdt,
                      deadline: c.deadline,
                      isPriority: c.isPriority,
                      status: c.status,
                    });
                    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/campaigns/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
                      setStatusMsg(`Deleted campaign ${c.id}.`);
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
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

      <form
        ref={formRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/campaigns', {
              method: 'POST',
              body: JSON.stringify(form),
            });
            setStatusMsg('Campaign saved.');
            setForm(EMPTY_CAMPAIGN_FORM);
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${form.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {form.id ? 'Edit Campaign' : 'Add Fundraising Campaign'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_CAMPAIGN_FORM)}
              className="text-xs text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Campaign Title (English)"
            value={form.titleEn}
            onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Campaign Title (Bangla)"
            value={form.titleBn}
            onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Linked Project"
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {projects.map((p) => (
              <option key={p.projectId} value={p.projectId}>
                {p.projectId} — {p.titleEn}
              </option>
            ))}
          </select>
          <select
            aria-label="Campaign Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as WorkflowStatus })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Target (BDT)</label>
            <input
              type="number"
              min={0}
              value={form.fundingTargetBdt}
              onChange={(e) => setForm({ ...form, fundingTargetBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Received (BDT)</label>
            <input
              type="number"
              min={0}
              value={form.fundsReceivedBdt}
              onChange={(e) => setForm({ ...form, fundsReceivedBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Allocated (BDT)</label>
            <input
              type="number"
              min={0}
              value={form.fundsAllocatedBdt}
              onChange={(e) => setForm({ ...form, fundsAllocatedBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Utilized (BDT)</label>
            <input
              type="number"
              min={0}
              value={form.fundsUtilizedBdt}
              onChange={(e) => setForm({ ...form, fundsUtilizedBdt: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Deadline</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>
        <textarea
          rows={2}
          placeholder="Objective (English)"
          value={form.objectiveEn}
          onChange={(e) => setForm({ ...form, objectiveEn: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <textarea
          rows={2}
          placeholder="Objective (Bangla)"
          value={form.objectiveBn}
          onChange={(e) => setForm({ ...form, objectiveBn: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={form.isPriority}
            onChange={(e) => setForm({ ...form, isPriority: e.target.checked })}
            className="w-4 h-4 accent-[#007F78]"
          />
          <span>Priority Featured Campaign</span>
        </label>
        <div>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
          >
            Save Campaign
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================
 * 5. IMPACT & M&E INDICATORS TAB
 * ========================================================================== */
const EMPTY_IND_FORM = {
  id: '',
  programArea: PROGRAM_AREAS[0],
  projectId: 'AURA-EDU-2027-001',
  district: 'Gazipur',
  reportingYear: '2027',
  beneficiaryGroup: '',
  indicatorType: 'Output' as 'Output' | 'Outcome',
  title: '',
  definition: '',
  unit: 'Participants',
  baseline: '0',
  target: '',
  actualResult: 'Reporting in progress',
  reportingPeriod: 'FY 2026–2027',
  dataSource: 'Project Register',
  verificationMethod: 'Internal M&E Verification',
  verificationStatus: 'Reporting in progress' as ImpactIndicator['verificationStatus'],
  responsibleOfficer: 'Program Monitoring Focal',
};

export function ImpactIndicatorsTab({
  indicators,
  projects,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  indicators: ImpactIndicator[];
  projects: Project[];
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [form, setForm] = useState(EMPTY_IND_FORM);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">Impact &amp; M&amp;E Indicators ({indicators.length})</h2>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_IND_FORM);
              formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
          >
            + New Indicator
          </button>
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {indicators.map((ind) => (
            <div key={ind.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div>
                <div className="font-semibold text-[#153B3A]">{ind.title}</div>
                <div className="text-xs text-[#536765]">
                  {ind.indicatorType} · {ind.projectId} · Target: {ind.target} · Actual: {ind.actualResult} ({ind.verificationStatus})
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: ind.id,
                      programArea: ind.programArea,
                      projectId: ind.projectId,
                      district: ind.district,
                      reportingYear: ind.reportingYear,
                      beneficiaryGroup: ind.beneficiaryGroup,
                      indicatorType: ind.indicatorType,
                      title: ind.title,
                      definition: ind.definition,
                      unit: ind.unit,
                      baseline: ind.baseline,
                      target: ind.target,
                      actualResult: ind.actualResult,
                      reportingPeriod: ind.reportingPeriod,
                      dataSource: ind.dataSource,
                      verificationMethod: ind.verificationMethod,
                      verificationStatus: ind.verificationStatus,
                      responsibleOfficer: ind.responsibleOfficer,
                    });
                    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/indicators/${encodeURIComponent(ind.id)}`, { method: 'DELETE' });
                      setStatusMsg(`Deleted indicator ${ind.id}.`);
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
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

      <form
        ref={formRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/indicators', {
              method: 'POST',
              body: JSON.stringify(form),
            });
            setStatusMsg('M&E indicator saved.');
            setForm(EMPTY_IND_FORM);
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${form.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {form.id ? 'Edit M&E Indicator' : 'Add M&E Indicator'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_IND_FORM)}
              className="text-xs text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            required
            placeholder="Indicator Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="sm:col-span-2 px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Indicator Type"
            value={form.indicatorType}
            onChange={(e) => setForm({ ...form, indicatorType: e.target.value as 'Output' | 'Outcome' })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="Output">Output</option>
            <option value="Outcome">Outcome</option>
          </select>
          <select
            aria-label="Program Area"
            value={form.programArea}
            onChange={(e) => setForm({ ...form, programArea: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {PROGRAM_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
          <select
            aria-label="Project ID"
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
            placeholder="District"
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Baseline"
            value={form.baseline}
            onChange={(e) => setForm({ ...form, baseline: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Target"
            value={form.target}
            onChange={(e) => setForm({ ...form, target: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Actual Result"
            value={form.actualResult}
            onChange={(e) => setForm({ ...form, actualResult: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Unit (e.g. Workbook sets)"
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Beneficiary Group"
            value={form.beneficiaryGroup}
            onChange={(e) => setForm({ ...form, beneficiaryGroup: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Verification Status"
            value={form.verificationStatus}
            onChange={(e) =>
              setForm({
                ...form,
                verificationStatus: e.target.value as ImpactIndicator['verificationStatus'],
              })
            }
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="Reporting in progress">Reporting in progress</option>
            <option value="Baseline pending">Baseline pending</option>
            <option value="Verified">Verified</option>
          </select>
        </div>
        <textarea
          rows={2}
          placeholder="Indicator Definition"
          value={form.definition}
          onChange={(e) => setForm({ ...form, definition: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
        >
          Save M&amp;E Indicator
        </button>
      </form>
    </div>
  );
}
