import React from 'react';
import type { Language } from '../shared/types';
import { SafeImage } from './SafeImage';

interface EditorialPhotoFigureProps {
  src: string;
  alt: string;
  lang: Language;
  photoPlace?: string;
  photoDate?: string;
  isIllustration?: boolean;
  consentRecorded?: boolean;
  aspectClassName?: string;
}

export function EditorialPhotoFigure({
  src,
  alt,
  lang,
  photoPlace,
  photoDate,
  isIllustration,
  consentRecorded,
  aspectClassName = 'h-60 w-full',
}: EditorialPhotoFigureProps) {
  if (!src) return null;

  return (
    <figure className="relative overflow-hidden rounded-lg border border-[#DCE8E2] bg-[#F4F9F6]">
      <div className={`relative ${aspectClassName} overflow-hidden`}>
        <SafeImage src={src} alt={alt} className="w-full h-full object-cover" />
        {isIllustration && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 text-[11px] font-mono font-semibold bg-[#153B3A]/90 text-white rounded">
            {lang === 'bn' ? 'চিত্রণ' : 'Illustration'}
          </span>
        )}
      </div>
      {(photoPlace || photoDate || isIllustration || consentRecorded) && (
        <figcaption className="px-3.5 py-2 text-xs text-[#536765] border-t border-[#DCE8E2] bg-white flex flex-wrap items-center justify-between gap-2">
          <span>
            {isIllustration
              ? lang === 'bn'
                ? 'প্রতিনিধিত্বমূলক চিত্রণ — প্রকৃত মাঠপর্যায়ের ছবি নয়'
                : 'Illustration — representative artwork (not a field photograph)'
              : [photoPlace || 'Bangladesh', photoDate].filter(Boolean).join(' · ')}
          </span>
          {!isIllustration && consentRecorded && (
            <span className="font-mono text-[11px] text-[#007F78]">
              {lang === 'bn' ? 'সম্মতি সংরক্ষিত' : 'Consent recorded'}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
