import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, FileText, FolderKanban, Newspaper, Search, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAM_PILLARS } from '../i18n/translations';

interface SearchResultItem {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  href: string;
  kind: 'project' | 'pillar' | 'news' | 'document' | 'policy' | 'diary' | 'page';
}

export function SearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { bootstrap, lang, navigate } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const index = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];

    for (const p of bootstrap?.projects || []) {
      items.push({
        id: `proj-${p.projectId}`,
        category: lang === 'bn' ? 'প্রকল্প পাসপোর্ট' : 'Project Passport',
        title: lang === 'bn' ? p.titleBn : p.titleEn,
        subtitle: `${p.projectId} · ${p.district} · ${p.status}`,
        href: `/projects/${p.projectId}`,
        kind: 'project',
      });
    }

    for (const pil of PROGRAM_PILLARS) {
      items.push({
        id: `pil-${pil.slug}`,
        category: lang === 'bn' ? 'কর্মসূচি ক্ষেত্র' : 'Program Area',
        title: lang === 'bn' ? pil.titleBn : pil.titleEn,
        subtitle: lang === 'bn' ? pil.descriptionBn : pil.descriptionEn,
        href: `/our-work/${pil.slug}`,
        kind: 'pillar',
      });
    }

    for (const n of bootstrap?.news || []) {
      items.push({
        id: `news-${n.id}`,
        category: n.contentType,
        title: lang === 'bn' ? n.titleBn : n.titleEn,
        subtitle: `${n.location} · ${n.publicationDate}`,
        href: `/news/${n.slug}`,
        kind: 'news',
      });
    }

    for (const d of bootstrap?.documents || []) {
      items.push({
        id: `doc-${d.id}`,
        category: d.category,
        title: d.title,
        subtitle: `${d.reportingPeriod} · ${d.version}`,
        href: '/impact#library',
        kind: 'document',
      });
    }

    for (const pol of bootstrap?.policies || []) {
      items.push({
        id: `pol-${pol.id}`,
        category: lang === 'bn' ? 'নীতিমালা' : 'Policy',
        title: pol.title,
        subtitle: `${pol.category} · ${pol.approvalStatus}`,
        href: '/governance',
        kind: 'policy',
      });
    }

    for (const fd of bootstrap?.fieldDiaries || []) {
      items.push({
        id: `fd-${fd.id}`,
        category: lang === 'bn' ? 'মাঠপর্যায়ের ডায়েরি' : 'Field Diary',
        title: lang === 'bn' ? fd.titleBn : fd.titleEn,
        subtitle: `${fd.location} · ${fd.entryDate}`,
        href: '/field-diaries',
        kind: 'diary',
      });
    }

    const keyPages: Array<{ titleEn: string; titleBn: string; href: string; sub: string }> = [
      { titleEn: 'Photo & Video Gallery', titleBn: 'ফটো ও ভিডিও গ্যালারি', href: '/gallery', sub: 'Field photography & video documentation' },
      { titleEn: 'Legal Verification & Audits', titleBn: 'আইনি নিবন্ধন ও অডিট', href: '/verify', sub: 'Registration, tax & audit verification' },
      { titleEn: 'Financial Transparency Portal', titleBn: 'আর্থিক স্বচ্ছতা পোর্টাল', href: '/transparency', sub: 'Income, utilization & safeguarding reporting' },
      { titleEn: 'Report a Safeguarding Concern', titleBn: 'গোপন অভিযোগ জানান', href: '/transparency/report-concern', sub: 'Confidential safeguarding & whistleblowing' },
      { titleEn: 'Volunteer, Membership & Careers', titleBn: 'স্বেচ্ছাসেবা, সদস্যপদ ও ক্যারিয়ার', href: '/get-involved#forms', sub: 'Apply to volunteer, become a member, or partner' },
      { titleEn: 'Donate / Monthly Sustainer', titleBn: 'অনুদান ও মাসিক সহায়তা', href: '/donate', sub: 'Restricted project or general donations' },
      { titleEn: 'Zakat Calculator', titleBn: 'যাকাত ক্যালকুলেটর', href: '/zakat', sub: '2.5% Zakat calculation & project allocation' },
    ];
    for (const kp of keyPages) {
      items.push({
        id: `pg-${kp.href}`,
        category: lang === 'bn' ? 'পৃষ্ঠা' : 'Page',
        title: lang === 'bn' ? kp.titleBn : kp.titleEn,
        subtitle: kp.sub,
        href: kp.href,
        kind: 'page',
      });
    }

    return items;
  }, [bootstrap, lang]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 8);
    return index
      .filter((item) => `${item.category} ${item.title} ${item.subtitle}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [index, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#153B3A]/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'ওয়েবসাইট অনুসন্ধান' : 'Search AURA Foundation'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#DCE8E2] rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#DCE8E2]">
          <Search className="w-4 h-4 text-[#007F78] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'প্রকল্প, কর্মসূচি, প্রতিবেদন বা নীতিমালা খুঁজুন...'
                : 'Search projects, programs, reports, policies, or pages...'
            }
            className="flex-1 text-sm text-[#153B3A] placeholder-[#536765] focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded text-[#536765] hover:text-[#153B3A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#DCE8E2]">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#536765]">
              {lang === 'bn'
                ? 'কোনো ফলাফল পাওয়া যায়নি। অন্য কোনো শব্দ দিয়ে চেষ্টা করুন।'
                : 'No matching published records found. Try another keyword.'}
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(item.href);
                }}
                className="w-full text-left px-4 py-3 hover:bg-[#F4F9F6] flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-0.5 text-[#007F78] shrink-0">
                    {item.kind === 'project' || item.kind === 'pillar' ? (
                      <FolderKanban className="w-4 h-4" aria-hidden="true" />
                    ) : item.kind === 'policy' ? (
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    ) : item.kind === 'news' || item.kind === 'diary' ? (
                      <Newspaper className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <FileText className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono uppercase text-[#007F78]">{item.category}</div>
                    <div className="text-sm font-semibold text-[#153B3A] truncate">{item.title}</div>
                    <div className="text-xs text-[#536765] truncate">{item.subtitle}</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#536765] shrink-0" aria-hidden="true" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
