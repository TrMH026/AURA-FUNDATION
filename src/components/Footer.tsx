import React from 'react';
import { useApp } from '../context/AppContext';
import { UI_COPY } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { AuraLogo } from './AuraLogo';
import { SocialConnectBar } from './SocialConnectBar';

export function Footer({ onPrivacyChoices }: { onPrivacyChoices: () => void }) {
  const { bootstrap, navigate, lang, setLang, setQaOpen } = useApp();
  const copy = UI_COPY[lang];
  const photos = (bootstrap?.gallery || []).slice(0, 6);

  return (
    <footer className="bg-[#F4F9F6] border-t border-[#DCE8E2] text-[#153B3A] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#DCE8E2]">
          {/* Institutional Identity Column */}
          <div className="lg:col-span-4 space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-block bg-white p-2 rounded-md border border-[#DCE8E2]"
            >
              <AuraLogo variant="horizontal" />
            </a>
            <p className="text-sm text-[#153B3A] font-medium leading-relaxed">
              {copy.brandOfficial}
            </p>
            <p className="text-sm text-[#536765] leading-relaxed">
              {copy.missionText}
            </p>
            <p className="text-xs font-mono text-[#007F78] tracking-wide">
              {lang === 'bn' ? 'কর্ম · স্বচ্ছতা · অগ্রগতি' : 'Action · Transparency · Advancement'}
            </p>
            {photos.length > 0 && (
              <div className="pt-2 space-y-3">
                <h3 className="text-sm font-semibold text-[#153B3A]">{lang === 'bn' ? 'গ্যালারি' : 'Gallery'}</h3>
                <ul className="grid grid-cols-3 gap-2 max-w-xs">
                  {photos.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => navigate('/gallery')}
                        className="block w-full rounded overflow-hidden border border-[#DCE8E2] hover:border-[#007F78] cursor-pointer"
                      >
                        <SafeImage src={p.imageUrl} alt={(lang === 'bn' && p.captionBn) || p.captionEn} className="w-full aspect-[4/3] object-cover" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Institutional Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-[#153B3A]">
              {lang === 'bn' ? 'প্রতিষ্ঠান' : 'Institution'}
            </h3>
            <ul className="space-y-2 text-sm text-[#536765]">
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'আমাদের সম্পর্কে' : 'About AURA'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/our-work')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'আমাদের কর্মসূচি' : 'Our Work (8 Pillars)'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/projects')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'প্রকল্প ও জেলা পাসপোর্ট' : 'Projects & Districts'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/field-diaries')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'মাঠপর্যায়ের ডায়েরি' : 'Field Diaries'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/rights')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'অধিকার ও আইনি সহায়তা' : 'Know Your Rights & Legal Aid'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/fundraisers')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'সহায়তাকারী ক্যাম্পেইন' : 'Personal Fundraisers'}
                </button>
              </li>
            </ul>
          </div>

          {/* Accountability & Institutional Trust */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-[#153B3A]">
              {lang === 'bn' ? 'স্বচ্ছতা ও জবাবদিহিতা' : 'Accountability & Trust'}
            </h3>
            <ul className="space-y-2 text-sm text-[#536765]">
              <li>
                <button type="button" onClick={() => navigate('/verify')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'আইনি নিবন্ধন ও অডিট যাচাই' : 'Legal Verification & Audits'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/governance')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'পরিচালনা পর্ষদ ও নীতিমালা' : 'Governance & Policies'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/annual-report')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'বার্ষিক প্রতিবেদন (পিডিএফ)' : 'Annual Report (Print/PDF)'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/transparency')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'আর্থিক স্বচ্ছতা পোর্টাল' : 'Financial Transparency Portal'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/community-voice')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'কমিউনিটি ভয়েস যাচাই' : 'Community Voice Ledger'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/transparency/report-concern')} className="text-[#007F78] font-medium hover:underline cursor-pointer text-left">
                  {lang === 'bn' ? 'গোপন সেফগার্ডিং অভিযোগ' : 'Report a Safeguarding Concern'}
                </button>
              </li>
            </ul>
          </div>

          {/* Participation & Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-[#153B3A]">
              {lang === 'bn' ? 'অংশগ্রহণ ও যোগাযোগ' : 'Participate & Support'}
            </h3>
            <ul className="space-y-2 text-sm text-[#536765]">
              <li>
                <button type="button" onClick={() => navigate('/donate')} className="hover:text-[#007F78] font-medium cursor-pointer text-left">
                  {lang === 'bn' ? 'মাসিক সহায়তা বা অনুদান' : 'Donate / Become a Sustainer'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/zakat')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'যাকাত ক্যালকুলেটর ও খাত' : 'Zakat Calculator & Giving'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/my-gift')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'আমার অনুদান ও সনদপত্র' : 'My Gift, Receipts & Cancel'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/partners')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'প্রাতিষ্ঠানিক পার্টনার পোর্টাল' : 'Partner & Donor Portal'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/get-involved#hours')} className="hover:text-[#007F78] cursor-pointer text-left">
                  {lang === 'bn' ? 'স্বেচ্ছাসেবী ও শ্রমঘণ্টা লগ' : 'Volunteer & Community Hours'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setQaOpen(true)} className="text-[#007F78] font-medium hover:underline cursor-pointer text-left">
                  {lang === 'bn' ? 'পাবলিক তথ্য সহায়ক (Q&A)' : 'Ask AURA Public Assistant'}
                </button>
              </li>
            </ul>

            <div className="pt-2">
              <SocialConnectBar variant="standard" includeEmail showLabel />
            </div>
          </div>
        </div>

        {/* Bottom Legal & Privacy Row */}
        <div className="pt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#536765]">
          <div className="space-y-1">
            <p>
              © {new Date().getFullYear()} {copy.brandOfficial} (AURA Foundation). All rights reserved.
            </p>
            <p>
              {lang === 'bn'
                ? 'তথ্য সুরক্ষা ও গোপনীয়তা: দাতা ও উপকারভোগীদের ব্যক্তিগত তথ্য কখনো জনসমক্ষে প্রকাশ করা হয় না।'
                : 'Privacy & Data Protection: Donor contact details, transaction references, and identifiable beneficiary records are never published publicly.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => navigate('/privacy')} className="hover:text-[#007F78] cursor-pointer">
              {lang === 'bn' ? 'গোপনীয়তা ও তথ্য সুরক্ষা নীতি' : 'Privacy & Data Policy'}
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={onPrivacyChoices} className="hover:text-[#007F78] cursor-pointer">
              {lang === 'bn' ? 'গোপনীয়তার পছন্দ' : 'Privacy choices'}
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => navigate('/admin')} className="hover:text-[#007F78] font-medium cursor-pointer">
              {lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              className="text-[#007F78] font-medium hover:underline cursor-pointer"
            >
              {lang === 'en' ? 'বাংলা সংস্করণ দেখুন' : 'Switch to English'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
