import React, { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSafeUrl } from '../shared/auraLogic';

/** Logos of current public partners, gliding above the footer. Renders nothing until there is one. */
export function PartnerLogoStrip() {
  const { bootstrap, lang, navigate } = useApp();
  const bn = lang === 'bn';
  const [paused, setPaused] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const partners = (bootstrap?.partners || []).filter(
    (p) => p.logoUrl && isSafeUrl(p.logoUrl) && (!p.endDate || p.endDate >= today),
  );
  if (partners.length === 0) return null;

  // One or two logos would only chase their own copies across the screen, so they stand still.
  const moving = partners.length > 2;
  // The strip holds two identical halves, each wider than a large screen, and jumps back unseen after the first.
  const half = moving ? Array.from({ length: Math.ceil(12 / partners.length) }, () => partners).flat() : partners;
  const items = moving ? [...half, ...half] : half;

  return (
    <section aria-labelledby="partner-logos-title" className="bg-white border-t border-[#DCE8E2] no-print">
      <div className="py-12 space-y-8">
        <div className="flex items-center justify-center gap-3 px-4">
          <h2 id="partner-logos-title" className="font-serif text-2xl sm:text-3xl text-[#007F78] text-center">
            {bn ? 'আমাদের অংশীদার' : 'Our Partners'}
          </h2>
          {moving && (
            <button
              type="button"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? (bn ? 'লোগো চালু করুন' : 'Play logo animation') : bn ? 'লোগো থামান' : 'Pause logo animation'}
              className="p-2 text-[#536765] hover:text-[#007F78] rounded-full cursor-pointer motion-reduce:hidden"
            >
              {paused ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
            </button>
          )}
        </div>
        <div className="overflow-hidden">
          <ul
            className={moving ? 'logo-strip' : 'flex flex-wrap justify-center'}
            style={moving ? { animationDuration: `${half.length * 4}s`, animationPlayState: paused ? 'paused' : undefined } : undefined}
          >
            {items.map((p, i) => {
              const copy = i >= partners.length;
              return (
                <li key={i} aria-hidden={copy || undefined} className={`px-6 sm:px-10 shrink-0 ${copy ? 'motion-reduce:hidden' : ''}`}>
                  <button
                    type="button"
                    title={p.name}
                    tabIndex={copy ? -1 : undefined}
                    onClick={() => navigate('/partners')}
                    className="p-2 rounded-md border border-transparent hover:border-[#007F78] cursor-pointer"
                  >
                    <img
                      src={p.logoUrl}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="h-20 w-40 sm:h-24 sm:w-52 object-contain text-xs text-[#153B3A]"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
