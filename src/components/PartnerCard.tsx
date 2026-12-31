import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSafeUrl } from '../shared/auraLogic';
import type { PartnerItem } from '../shared/types';

export function PartnerCard({ partner, showProject = true }: { partner: PartnerItem; showProject?: boolean }) {
  const { bootstrap, lang, navigate } = useApp();
  const bn = lang === 'bn';
  const project = showProject ? bootstrap?.projects.find((p) => p.projectId === partner.projectId) : undefined;
  const ended = partner.endDate && partner.endDate < new Date().toISOString().slice(0, 10);
  const period = [partner.startDate, partner.endDate || (partner.startDate && (bn ? 'চলমান' : 'ongoing'))]
    .filter(Boolean)
    .join(' – ');

  return (
    <li className="p-4 flex items-start gap-4">
      {partner.logoUrl && isSafeUrl(partner.logoUrl) && (
        <img
          src={partner.logoUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-20 h-14 object-contain shrink-0"
        />
      )}
      <div className="min-w-0 space-y-1">
        <h3 className="text-sm font-semibold text-[#153B3A] break-words">{partner.name}</h3>
        <p className="text-xs text-[#536765]">
          {[partner.category, period, ended && (bn ? 'সম্পন্ন' : 'completed')].filter(Boolean).join(' · ')}
        </p>
        {partner.description && <p className="text-xs text-[#536765] leading-relaxed">{partner.description}</p>}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#007F78]">
          {project && (
            <button
              type="button"
              onClick={() => navigate(`/projects/${project.projectId}`)}
              className="py-1 text-left hover:underline cursor-pointer"
            >
              {bn ? project.titleBn : project.titleEn}
            </button>
          )}
          {partner.websiteUrl && isSafeUrl(partner.websiteUrl) && (
            <a
              href={partner.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 inline-flex items-center gap-1 hover:underline"
            >
              <span>{bn ? 'ওয়েবসাইট' : 'Website'}</span>
              <span className="sr-only">: {partner.name}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>
        {partner.verifiedDate && (
          <p className="text-xs text-[#536765]">
            {bn ? 'যাচাইয়ের তারিখ' : 'Checked'} {partner.verifiedDate}
          </p>
        )}
      </div>
    </li>
  );
}
