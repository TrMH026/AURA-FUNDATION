import React, { useEffect, useState } from 'react';
import { ArrowRight, Calendar, Clock, MapPin, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  isSafeUrl,
  resolveDefaultPopupSegment,
  shouldDisplayProgramPopup,
} from '../shared/auraLogic';
import { getPrivacyChoices, POPUP_DISMISS_KEY } from '../privacyChoices';
import { SafeImage } from './SafeImage';

export function ProgramPopupModal() {
  const {
    bootstrap,
    path,
    lang,
    navigate,
    popupManualOpen,
    popupPreferredSegment,
    popupDismissalResetTick,
    closeManualProgramPopup,
  } = useApp();
  const popup = bootstrap?.popup;

  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(POPUP_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [segment, setSegment] = useState<'event' | 'program'>(() =>
    popup ? resolveDefaultPopupSegment(popup) : 'event',
  );

  useEffect(() => {
    if (popupDismissalResetTick > 0) {
      setDismissed(false);
    }
  }, [popupDismissalResetTick]);

  useEffect(() => {
    if (popup) {
      setSegment(popupPreferredSegment || resolveDefaultPopupSegment(popup));
    }
  }, [popup, popupPreferredSegment]);

  const handleClose = () => {
    closeManualProgramPopup();
    setDismissed(true);
    if (!getPrivacyChoices()?.popup) return;
    try {
      window.sessionStorage.setItem(POPUP_DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const visible = Boolean(
    popup && shouldDisplayProgramPopup(popup.enabled, path, dismissed, popupManualOpen),
  );

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible]);

  if (!popup || !visible) {
    return null;
  }

  const hasEventSegment = Boolean(
    popup.eventEnabled && (popup.eventTitleEn || popup.eventTitleBn || '').trim(),
  );
  const activeView: 'event' | 'program' = hasEventSegment ? segment : 'program';

  const badge =
    activeView === 'event'
      ? (lang === 'bn' ? popup.eventBadgeBn || 'নতুন ইভেন্ট' : popup.eventBadgeEn || 'New Event')
      : (lang === 'bn' ? popup.badgeBn : popup.badgeEn);

  const title =
    activeView === 'event'
      ? (lang === 'bn' ? popup.eventTitleBn || popup.eventTitleEn : popup.eventTitleEn) || popup.titleEn
      : lang === 'bn'
        ? popup.titleBn
        : popup.titleEn;

  const description =
    activeView === 'event'
      ? (lang === 'bn' ? popup.eventSummaryBn || popup.eventSummaryEn : popup.eventSummaryEn) || ''
      : lang === 'bn'
        ? popup.descriptionBn
        : popup.descriptionEn;

  const primaryLabel =
    activeView === 'event'
      ? (lang === 'bn'
          ? popup.eventCtaLabelBn || 'ইভেন্টে নিবন্ধন করুন'
          : popup.eventCtaLabelEn || 'Register to Attend')
      : lang === 'bn'
        ? popup.primaryCtaLabelBn
        : popup.primaryCtaLabelEn;

  const primaryHref =
    activeView === 'event' ? popup.eventCtaHref || '/get-involved#forms' : popup.primaryCtaHref;

  const secondaryLabel =
    activeView === 'event'
      ? (lang === 'bn' ? 'প্রকল্প দেখুন' : 'View Linked Program')
      : lang === 'bn'
        ? popup.secondaryCtaLabelBn
        : popup.secondaryCtaLabelEn;

  const secondaryHref =
    activeView === 'event' ? popup.primaryCtaHref || '/projects' : popup.secondaryCtaHref;

  const handleAction = (href: string) => {
    handleClose();
    if (!isSafeUrl(href)) return;
    if (href.startsWith('http://') || href.startsWith('https://')) {
      window.location.assign(href);
      return;
    }
    navigate(href || '/projects');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-[#153B3A]/65 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="aura-program-popup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-[#DCE8E2] rounded-xl shadow-2xl">
        <button
          type="button"
          onClick={handleClose}
          aria-label={lang === 'bn' ? 'পপ-আপ বন্ধ করুন' : 'Close announcement'}
          className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#153B3A] border border-[#DCE8E2] shadow-sm cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 relative h-36 sm:h-48 md:h-auto bg-[#F4F9F6] border-b md:border-b-0 md:border-r border-[#DCE8E2]">
            <SafeImage
              src={popup.imageUrl || '/src/assets/images/hero_community_education_1795800126023.jpg'}
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              {hasEventSegment && (
                <div
                  className="inline-flex items-center gap-1 p-1 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md mr-10"
                  role="tablist"
                  aria-label={lang === 'bn' ? 'ঘোষণা বিভাগ' : 'Announcement segments'}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'event'}
                    onClick={() => setSegment('event')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                      activeView === 'event'
                        ? 'bg-[#007F78] text-white'
                        : 'text-[#536765] hover:text-[#153B3A]'
                    }`}
                  >
                    {lang === 'bn' ? 'নতুন ইভেন্ট' : 'New Event'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'program'}
                    onClick={() => setSegment('program')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                      activeView === 'program'
                        ? 'bg-[#007F78] text-white'
                        : 'text-[#536765] hover:text-[#153B3A]'
                    }`}
                  >
                    {lang === 'bn' ? 'চলমান কর্মসূচি' : 'Active Program'}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pr-10 text-xs font-semibold text-[#007F78]">
                <span className="whitespace-nowrap">{badge}</span>
                {popup.projectId && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#153B3A] whitespace-nowrap">{popup.projectId}</span>
                  </>
                )}
              </div>

              <h2
                id="aura-program-popup-title"
                className="font-serif text-xl sm:text-2xl text-[#153B3A] leading-snug"
              >
                {title}
              </h2>

              {activeView === 'event' ? (
                <div className="p-3 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md space-y-1.5 text-xs text-[#153B3A]">
                  {popup.eventDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#007F78] shrink-0" aria-hidden="true" />
                      <span className="font-semibold tabular-nums">{popup.eventDate}</span>
                    </div>
                  )}
                  {popup.eventTime && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#007F78] shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">{popup.eventTime}</span>
                    </div>
                  )}
                  {(popup.eventVenueEn || popup.eventVenueBn) && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#007F78] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {lang === 'bn' ? popup.eventVenueBn || popup.eventVenueEn : popup.eventVenueEn}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                popup.programPeriod && (
                  <div className="inline-flex items-center gap-1.5 text-xs text-[#536765]">
                    <Calendar className="w-3.5 h-3.5 text-[#007F78] shrink-0" aria-hidden="true" />
                    <span>{popup.programPeriod}</span>
                  </div>
                )
              )}

              <p className="text-sm text-[#536765] leading-relaxed">{description}</p>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              {primaryLabel && (
                <button
                  type="button"
                  onClick={() => handleAction(primaryHref)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md transition-colors cursor-pointer"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {secondaryLabel && (
                <button
                  type="button"
                  onClick={() => handleAction(secondaryHref)}
                  className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#153B3A] bg-[#F4F9F6] hover:bg-[#E7F2EC] border border-[#DCE8E2] rounded-md transition-colors cursor-pointer"
                >
                  {secondaryLabel}
                </button>
              )}

              <button
                type="button"
                onClick={handleClose}
                className="ml-auto px-3 py-2 text-xs font-medium text-[#536765] hover:text-[#153B3A] cursor-pointer"
              >
                {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
