import React from 'react';
import { useApp } from '../context/AppContext';
import { isSafeUrl } from '../shared/auraLogic';

/** Logos of current public partners, shown above the footer. Renders nothing until there is one. */
export function PartnerLogoStrip() {
  const { bootstrap, lang, navigate } = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const partners = (bootstrap?.partners || []).filter(
    (p) => p.logoUrl && isSafeUrl(p.logoUrl) && (!p.endDate || p.endDate >= today),
  );
  if (partners.length === 0) return null;

  return (
    <section aria-labelledby="partner-logos-title" className="bg-white border-t border-[#DCE8E2] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <h2 id="partner-logos-title" className="font-serif text-xl text-[#153B3A] text-center">
          {lang === 'bn' ? 'আমাদের অংশীদার' : 'Our Partners'}
        </h2>
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          {partners.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                title={p.name}
                onClick={() => navigate('/partners')}
                className="p-2 rounded-md border border-transparent hover:border-[#007F78] cursor-pointer"
              >
                <img
                  src={p.logoUrl}
                  alt={p.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-14 w-32 object-contain text-xs text-[#153B3A]"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
