import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { parseVideoUrl } from '../shared/auraLogic';
import type { GalleryVideoItem } from '../shared/types';

const CONTROL = 'p-2.5 bg-white text-[#153B3A] hover:bg-[#E7F2EC] rounded-full cursor-pointer';

/** Nothing is loaded from the video company until the visitor presses play. */
function VideoCard({ video, bn }: { video: GalleryVideoItem; bn: boolean }) {
  const [playing, setPlaying] = useState(false);
  const player = parseVideoUrl(video.videoUrl);
  if (!player) return null;
  const title = (bn && video.titleBn) || video.titleEn;
  const description = (bn && video.descriptionBn) || video.descriptionEn;
  const host = new URL(player.src).hostname;
  const source = host.includes('youtube') ? 'YouTube' : host.includes('vimeo') ? 'Vimeo' : host;
  return (
    <li className="rounded-lg overflow-hidden border border-[#DCE8E2]">
      <div className="aspect-video bg-[#153B3A]">
        {!playing ? (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="w-full h-full flex flex-col items-center justify-center gap-3 text-white hover:bg-[#007F78] cursor-pointer"
          >
            <Play className="w-10 h-10" aria-hidden="true" />
            <span className="sr-only">{bn ? `ভিডিও চালান: ${title}` : `Play video: ${title}`}</span>
            <span className="px-4 text-xs">{bn ? `চালালে ${source} আপনার আইপি ঠিকানা পাবে` : `Playing connects you to ${source}`}</span>
          </button>
        ) : player.kind === 'file' ? (
          <video src={player.src} controls autoPlay className="w-full h-full" aria-label={title} />
        ) : (
          <iframe
            src={`${player.src}${player.src.includes('?') ? '&' : '?'}autoplay=1`}
            title={title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full"
          />
        )}
      </div>
      <div className="p-4 space-y-1">
        <h3 className="font-serif text-lg text-[#153B3A]">{title}</h3>
        <p className="text-xs text-[#536765]">{[video.category, video.location, video.recordedDate].filter(Boolean).join(' · ')}</p>
        {description && <p className="text-sm text-[#536765] leading-relaxed">{description}</p>}
      </div>
    </li>
  );
}

export function GalleryPage() {
  const { bootstrap, lang } = useApp();
  const bn = lang === 'bn';
  const photos = bootstrap?.gallery || [];
  const videos = bootstrap?.videos || [];
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = open === null ? undefined : photos[open];
  const caption = (p: (typeof photos)[number]) => (bn && p.captionBn) || p.captionEn;
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + photos.length) % photos.length));

  useEffect(() => {
    if (current && !dialog.current?.open) dialog.current?.showModal();
  }, [current]);

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <h1 className="font-serif text-3xl sm:text-5xl text-[#153B3A]">{bn ? 'ছবি ও ভিডিও গ্যালারি' : 'Photo & Video Gallery'}</h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            {bn ? 'সম্মতি নিয়ে প্রকাশিত আমাদের কাজের ছবি ও ভিডিও।' : 'Photos and videos of our work, published with consent.'}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {photos.length === 0 ? (
          <p className="text-sm text-[#536765]">{bn ? 'এখনো কোনো ছবি প্রকাশিত হয়নি।' : 'No photos have been published yet.'}</p>
        ) : (
          <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {photos.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  className="w-full text-left rounded-lg overflow-hidden border border-[#DCE8E2] hover:border-[#007F78] cursor-pointer"
                >
                  <SafeImage src={p.imageUrl} alt="" className="w-full aspect-[4/3] object-cover" />
                  <span className="block p-3 text-xs text-[#153B3A] line-clamp-2">{caption(p)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {videos.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-5">
          <h2 className="font-serif text-2xl text-[#153B3A]">{bn ? 'ভিডিও' : 'Videos'}</h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {videos.map((v) => (
              <VideoCard key={v.id} video={v} bn={bn} />
            ))}
          </ul>
        </section>
      )}

      <dialog
        ref={dialog}
        aria-label={bn ? 'বড় ছবি' : 'Large photo'}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') step(-1);
          if (e.key === 'ArrowRight') step(1);
        }}
        className="m-auto w-[min(64rem,94vw)] bg-transparent backdrop:bg-black/80"
      >
        {current && (
          <figure className="space-y-3">
            <SafeImage key={current.id} src={current.imageUrl} alt={caption(current)} loading="eager" className="w-full max-h-[72vh] object-contain" />
            <figcaption className="flex items-center justify-between gap-4 text-sm text-white">
              <span aria-live="polite">
                {caption(current)}
                <span className="block text-xs">{[current.photoPlace, current.photoDate].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="flex gap-2 shrink-0">
                {photos.length > 1 && (
                  <>
                    <button type="button" onClick={() => step(-1)} aria-label={bn ? 'আগের ছবি' : 'Previous photo'} className={CONTROL}>
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => step(1)} aria-label={bn ? 'পরের ছবি' : 'Next photo'} className={CONTROL}>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}
                <button type="button" onClick={() => dialog.current?.close()} aria-label={bn ? 'বন্ধ করুন' : 'Close'} className={CONTROL}>
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </span>
            </figcaption>
          </figure>
        )}
      </dialog>
    </div>
  );
}
