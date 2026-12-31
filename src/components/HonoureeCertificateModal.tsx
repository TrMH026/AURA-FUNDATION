import React from 'react';
import { Award, Printer, X } from 'lucide-react';
import type { CurrencyCode, HonoureeOccasion, Language } from '../shared/types';
import { AuraLogo } from './AuraLogo';
import { NakshiKanthaDivider } from './NakshiKanthaDivider';

interface CertificateData {
  referenceCode: string;
  certificateCode?: string;
  donorDisplayName: string;
  occasion?: HonoureeOccasion;
  honoureeName?: string;
  honoureeMessage?: string;
  amount: number;
  currency: CurrencyCode;
  amountBdt: number;
  projectTitle?: string;
  createdAt: string;
}

const OCCASION_LABELS: Record<HonoureeOccasion, { en: string; bn: string }> = {
  none: { en: 'Dedicated Contribution', bn: 'উৎসর্গীকৃত অনুদান' },
  eid: { en: 'Eid Mubarak Gift Dedication', bn: 'ঈদ মোবারক শুভেচ্ছা উপহার' },
  'pohela-boishakh': { en: 'Pohela Boishakh Tribute', bn: 'পহেলা বৈশাখ শুভেচ্ছা উপহার' },
  birthday: { en: 'Birthday Honour Gift', bn: 'জন্মদিনের শুভেচ্ছা উপহার' },
  'in-honour': { en: 'Gift in Honour', bn: 'সম্মাননা উপহার' },
  'in-memory': { en: 'Gift in Loving Memory', bn: 'শ্রদ্ধাঞ্জলি ও স্মৃতিতে উপহার' },
};

export function HonoureeCertificateModal({
  data,
  lang,
  onClose,
}: {
  data: CertificateData;
  lang: Language;
  onClose: () => void;
}) {
  const occasionLabel = OCCASION_LABELS[data.occasion || 'in-honour'] || OCCASION_LABELS['in-honour'];
  const dateText = (data.createdAt || new Date().toISOString()).slice(0, 10);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#153B3A]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'উৎসর্গ সনদপত্র' : 'Gift Dedication Certificate'}
    >
      <div className="bg-white rounded-xl max-w-2xl w-full shadow-2xl border border-[#DCE8E2] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#F4F9F6] border-b border-[#DCE8E2] no-print">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#153B3A]">
            <Award className="w-4 h-4 text-[#007F78]" />
            <span>{lang === 'bn' ? 'প্রিন্টযোগ্য উৎসর্গ সনদপত্র' : 'Printable Gift Dedication Certificate'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#007F78] hover:bg-[#006660] text-white rounded cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'প্রিন্ট / পিডিএফ' : 'Print / Save PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate"
              className="p-1.5 text-[#536765] hover:text-[#153B3A] rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 sm:p-10 print-certificate-sheet text-center space-y-5 bg-white">
          <div className="flex justify-center">
            <AuraLogo variant="horizontal" />
          </div>

          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#007F78]">
            {lang === 'bn' ? occasionLabel.bn : occasionLabel.en}
          </p>

          <NakshiKanthaDivider />

          <h2 className="editorial-headline text-3xl sm:text-4xl font-bold text-[#153B3A]">
            {lang === 'bn' ? 'কৃতজ্ঞতা ও সম্মাননা সনদ' : 'Certificate of Solidarity & Gift'}
          </h2>

          <p className="text-sm text-[#536765]">
            {lang === 'bn' ? 'এই অনুদানটি সাদরে উৎসর্গ করা হয়েছে:' : 'This contribution has been thoughtfully dedicated in honour of'}
          </p>

          <p className="editorial-headline text-2xl sm:text-3xl font-bold text-[#007F78] underline underline-offset-8 decoration-[#42B86B]/60">
            {data.honoureeName || (lang === 'bn' ? 'সম্মানিত ব্যক্তি' : 'Beloved Honouree')}
          </p>

          {data.honoureeMessage && (
            <blockquote className="max-w-lg mx-auto italic text-sm text-[#153B3A] bg-[#F4F9F6] border-l-4 border-[#007F78] px-5 py-3 text-left rounded-r">
              “{data.honoureeMessage}”
            </blockquote>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 text-left border-t border-b border-[#DCE8E2] py-4 text-xs">
            <div>
              <span className="text-[#536765] block">{lang === 'bn' ? 'দাতা' : 'Presented By'}</span>
              <strong className="text-[#153B3A]">{data.donorDisplayName}</strong>
            </div>
            <div>
              <span className="text-[#536765] block">{lang === 'bn' ? 'সহায়তার খাত' : 'Supported Program'}</span>
              <strong className="text-[#153B3A]">
                {data.projectTitle || (lang === 'bn' ? 'অরা সাধারণ তহবিল' : 'AURA General Foundation Fund')}
              </strong>
            </div>
            <div>
              <span className="text-[#536765] block">{lang === 'bn' ? 'অবদান' : 'Contribution'}</span>
              <strong className="text-[#153B3A] tabular-nums">
                {data.currency} {data.amount.toLocaleString()} (BDT {data.amountBdt.toLocaleString()})
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between text-xs text-[#536765] font-mono pt-2 gap-2">
            <span>Ref: {data.referenceCode}</span>
            {data.certificateCode && <span>Cert ID: {data.certificateCode}</span>}
            <span>Date: {dateText}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
