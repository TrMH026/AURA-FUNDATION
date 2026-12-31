import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

const CONTROL = 'p-2.5 bg-white text-[#153B3A] hover:bg-[#E7F2EC] rounded-full cursor-pointer';

export function GalleryPage() {
  const { bootstrap, lang } = useApp();
  const bn = lang === 'bn';
  const photos = bootstrap?.gallery || [];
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
          <h1 className="font-serif text-3xl sm:text-5xl text-[#153B3A]">{bn ? 'ছবির গ্যালারি' : 'Photo Gallery'}</h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            {bn ? 'সম্মতি নিয়ে প্রকাশিত আমাদের কাজের ছবি।' : 'Photos of our work, published with consent.'}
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
