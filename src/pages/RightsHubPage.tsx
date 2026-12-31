import React, { useState } from 'react';
import { BookOpen, PhoneCall, Scale, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

interface RightsCategory {
  id: string;
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  pointsEn: string[];
  pointsBn: string[];
  referenceEn: string;
  referenceBn: string;
}

const RIGHTS_CATEGORIES: RightsCategory[] = [
  {
    id: 'labor',
    titleEn: 'Labor, Fair Wages & Safe Workplaces',
    titleBn: 'শ্রম, ন্যায্য মজুরি ও নিরাপদ কর্মক্ষেত্র',
    summaryEn:
      'Rights of garment, informal, domestic, and agricultural workers under Bangladesh Labour Act frameworks.',
    summaryBn:
      'বাংলাদেশ শ্রম আইন কাঠামোর অধীনে পোশাক, অপ্রাতিষ্ঠানিক, গৃহকর্মী ও কৃষি শ্রমিকদের মৌলিক অধিকার।',
    pointsEn: [
      'Written appointment terms, transparent overtime calculation, and timely wage disbursement.',
      'Mandatory maternity benefit protection and safe, hazard-free occupational working conditions.',
      'Right to file workplace grievances without unlawful termination or wage withholding.',
    ],
    pointsBn: [
      'লিখিত নিয়োগ শর্তাবলি, স্বচ্ছ ওভারটাইম হিসাব এবং সময়মতো পূর্ণ মজুরি পাওয়ার অধিকার।',
      'বাধ্যতামূলক মাতৃত্বকালীন ছুটি ও ভাতা সুরক্ষা এবং ঝুঁকিমুক্ত নিরাপদ কর্মপরিবেশ।',
      'বেআইনি বরখাস্ত বা মজুরি আটকে রাখা ছাড়া কর্মক্ষেত্রে ন্যায্য অভিযোগ দায়েরের অধিকার।',
    ],
    referenceEn: 'Bangladesh Labour Act 2006 (as amended) & DIFE Inspection Channels',
    referenceBn: 'বাংলাদেশ শ্রম আইন ২০০৬ (সংশোধিত) ও কলকারখানা পরিদর্শন অধিদপ্তর',
  },
  {
    id: 'women-child',
    titleEn: 'Women, Youth & Child Safeguarding Rights',
    titleBn: 'নারী, কিশোরী ও শিশু সুরক্ষা অধিকার',
    summaryEn:
      'Constitutional protections against gender-based violence, child marriage, and unequal access to education.',
    summaryBn:
      'লিঙ্গভিত্তিক সহিংসতা, বাল্যবিবাহ এবং শিক্ষায় বৈষম্যের বিরুদ্ধে সাংবিধানিক ও আইনি সুরক্ষা।',
    pointsEn: [
      'Legal age of marriage protections and immediate district-level intervention to prevent child marriage.',
      'Right to free Victim Support Centre shelters, One-Stop Crisis Centres, and legal aid counsel.',
      'Zero tolerance for harassment in schools, community training hubs, or public transport.',
    ],
    pointsBn: [
      'বাল্যবিবাহ প্রতিরোধে আইনি বিবাহের বয়স সুরক্ষা ও তাৎক্ষণিক জেলা প্রশাসনিক সহায়তা।',
      'বিনামূল্যে ভিকটিম সাপোর্ট সেন্টার, ওয়ান-স্টপ ক্রাইসিস সেন্টার ও আইনি সহায়তা পাওয়ার অধিকার।',
      'শিক্ষাপ্রতিষ্ঠান, প্রশিক্ষণ কেন্দ্র এবং গণপরিবহনে হয়রানির বিরুদ্ধে শূন্য সহনশীলতা।',
    ],
    referenceEn: 'Child Marriage Restraint Act 2017 & Prevention of Oppression Against Women and Children Act',
    referenceBn: 'বাল্যবিবাহ নিরোধ আইন ২০১৭ ও নারী ও শিশু নির্যাতন দমন আইন',
  },
  {
    id: 'climate-civic',
    titleEn: 'Climate-Displaced Entitlements & Civic Dignity',
    titleBn: 'জলবায়ু উদ্বাস্তু অধিকার ও নাগরিক মর্যাদা',
    summaryEn:
      'Social safety net access, NID restoration after river erosion/cyclones, and public relief accountability.',
    summaryBn:
      'নদীভাঙন বা ঘূর্ণিঝড়ের পর সামাজিক নিরাপত্তা বেষ্টনী, এনআইডি পুনঃস্থাপন ও ত্রাণ স্বচ্ছতা।',
    pointsEn: [
      'Equal access to emergency shelter, clean water, and government social protection allowances without bribery.',
      'Union Parishad & Upazila grievance redress for fair relief distribution lists.',
      'Community right to participate in local disaster preparedness and livelihood adaptation planning.',
    ],
    pointsBn: [
      'ঘুষ বা বৈষম্য ছাড়া জরুরি আশ্রয়কেন্দ্র, বিশুদ্ধ পানি ও সরকারি ভাতার সমান সুযোগ।',
      'ত্রাণ বিতরণ তালিকায় ন্যায্যতার জন্য ইউনিয়ন ও উপজেলা পর্যায়ে অভিযোগ নিষ্পত্তির সুযোগ।',
      'স্থানীয় দুর্যোগ প্রস্তুতি ও জীবিকা অভিযোজন পরিকল্পনায় জনগোষ্ঠীর অংশগ্রহণের অধিকার।',
    ],
    referenceEn: 'Disaster Management Act frameworks & Union Parishad Citizen Charters',
    referenceBn: 'দুর্যোগ ব্যবস্থাপনা আইন ও ইউনিয়ন পরিষদ নাগরিক সনদ',
  },
  {
    id: 'digital-privacy',
    titleEn: 'Digital Safety & Beneficiary Data Privacy',
    titleBn: 'ডিজিটাল নিরাপত্তা ও উপকারভোগী তথ্য সুরক্ষা',
    summaryEn:
      'How community members control consent for photos, health data, and mobile financial assistance.',
    summaryBn:
      'আলোকচিত্র, স্বাস্থ্য তথ্য এবং মোবাইল আর্থিক সহায়তায় নাগরিকদের সম্মতি ও তথ্যের গোপনীয়তা।',
    pointsEn: [
      'Right to refuse photography or filming without losing eligibility for any AURA service or aid.',
      'Personal phone numbers, NIDs, and family hardship stories must never be shared publicly by NGOs.',
      'Protection against cyber harassment, online impersonation, and fraudulent aid-fee scams.',
    ],
    pointsBn: [
      'কোনো ছবি বা ভিডিওতে সম্মতি না দিয়েও অরা ফাউন্ডেশনের সকল সেবা পাওয়ার পূর্ণ অধিকার।',
      'ব্যক্তিগত ফোন নম্বর, এনআইডি বা পারিবারিক সংকটের বিবরণ কোনো এনজিও জনসমক্ষে প্রকাশ করতে পারবে না।',
      'সাইবার হয়রানি, ভুয়া পরিচয় এবং সহায়তার নামে প্রতারণামূলক ফি আদায়ের বিরুদ্ধে সুরক্ষা।',
    ],
    referenceEn: 'AURA Informed Consent Standard & Right to Information Act 2009',
    referenceBn: 'অরা ফাউন্ডেশন সম্মতি নীতি ও তথ্য অধিকার আইন ২০০৯',
  },
];

const HELPLINES = [
  {
    number: '999',
    nameEn: 'Bangladesh National Emergency Service',
    nameBn: 'জাতীয় জরুরি সেবা (পুলিশ, ফায়ার সার্ভিস, অ্যাম্বুলেন্স)',
    hours: '24/7 Toll-Free',
  },
  {
    number: '109',
    nameEn: 'Violence Against Women & Children Prevention Helpline',
    nameBn: 'নারী ও শিশু নির্যাতন প্রতিরোধ হেল্পলাইন',
    hours: '24/7 Toll-Free',
  },
  {
    number: '1098',
    nameEn: 'Child Helpline Bangladesh (Ministry of Social Welfare)',
    nameBn: 'চাইল্ড হেল্পলাইন বাংলাদেশ (শিশু সুরক্ষা)',
    hours: '24/7 Toll-Free',
  },
  {
    number: '16430',
    nameEn: 'National Legal Aid Services Organization (NLASO)',
    nameBn: 'জাতীয় আইনগত সহায়তা প্রদান সংস্থা (সরকারি লিগ্যাল এইড)',
    hours: 'Government Free Legal Aid',
  },
  {
    number: '106',
    nameEn: 'Anti-Corruption Commission (ACC) Hotline',
    nameBn: 'দুর্নীতি দমন কমিশন (দুদক) হটলাইন',
    hours: 'Office Hours Toll-Free',
  },
];

export function RightsHubPage() {
  const { lang, navigate } = useApp();
  const [selectedId, setSelectedId] = useState<string>('all');

  const visibleCategories =
    selectedId === 'all' ? RIGHTS_CATEGORIES : RIGHTS_CATEGORIES.filter((c) => c.id === selectedId);

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-4">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn'
              ? 'মানবাধিকার ও আইনি সহায়তা কেন্দ্র'
              : 'Human Rights Empowerment & Free Legal Aid Directory'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A]">
            {lang === 'bn'
              ? 'আপনার অধিকার জানুন ও জরুরি সহায়তা পান'
              : 'Know Your Rights & Verified Legal Aid Hub'}
          </h1>
          <p className="text-base text-[#536765] max-w-3xl leading-relaxed">
            {lang === 'bn'
              ? 'অরা ফাউন্ডেশনের মানবিক মর্যাদা, শ্রম অধিকার, নারী ও শিশু সুরক্ষা এবং তথ্য গোপনীয়তার অংশ হিসেবে বাংলা ও ইংরেজিতে সহজ আইনি নির্দেশিকা ও জাতীয় হেল্পলাইন।'
              : 'True empowerment pairs relief with legal literacy. Explore plain-language bilingual guides on labor, women & child safeguarding, climate-displacement entitlements, and verified free national legal aid channels in Bangladesh.'}
          </p>

          <div className="flex flex-wrap gap-2 pt-2" role="group" aria-label="Filter rights guides">
            {[
              { id: 'all', en: 'All Guides', bn: 'সকল নির্দেশিকা' },
              { id: 'labor', en: 'Labor & Wages', bn: 'শ্রম ও মজুরি' },
              { id: 'women-child', en: 'Women & Child Safety', bn: 'নারী ও শিশু সুরক্ষা' },
              { id: 'climate-civic', en: 'Climate & Relief Rights', bn: 'জলবায়ু ও ত্রাণ অধিকার' },
              { id: 'digital-privacy', en: 'Consent & Digital Privacy', bn: 'তথ্য ও সম্মতি সুরক্ষা' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedId(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  selectedId === tab.id
                    ? 'bg-[#007F78] text-white'
                    : 'bg-white border border-[#DCE8E2] text-[#153B3A] hover:border-[#007F78]'
                }`}
              >
                {lang === 'bn' ? tab.bn : tab.en}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Verified Bangladesh National Helplines */}
        <div className="border-2 border-[#007F78] rounded-xl p-6 sm:p-8 bg-[#F4F9F6] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[#007F78]">
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
              <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                {lang === 'bn'
                  ? 'বাংলাদেশ জাতীয় জরুরি ও বিনামূল্যে আইনি সহায়তা হেল্পলাইন'
                  : 'Verified Bangladesh National Emergency & Free Legal Aid Helplines'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/transparency/report-concern')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#007F78] hover:bg-[#006660] text-white rounded-md cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>
                {lang === 'bn' ? 'অরা সেফগার্ডিং অভিযোগ জানান' : 'Report AURA Safeguarding Concern'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {HELPLINES.map((h) => (
              <div key={h.number} className="bg-white border border-[#DCE8E2] rounded-lg p-4 space-y-1.5">
                <a
                  href={`tel:${h.number}`}
                  className="font-mono text-2xl font-bold text-[#007F78] hover:underline block"
                >
                  {h.number}
                </a>
                <p className="text-xs font-semibold text-[#153B3A]">
                  {lang === 'bn' ? h.nameBn : h.nameEn}
                </p>
                <p className="text-[11px] font-mono text-[#536765]">{h.hours}</p>
              </div>
            ))}
          </div>
        </div>

        <NakshiKanthaDivider
          label={lang === 'bn' ? 'মৌলিক অধিকার নির্দেশিকা' : 'Plain-Language Rights Guides'}
        />

        {/* Bilingual Rights Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {visibleCategories.map((cat) => (
            <article
              key={cat.id}
              className="border border-[#DCE8E2] rounded-xl p-6 sm:p-7 bg-white flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase text-[#007F78]">
                  <Scale className="w-4 h-4" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'নাগরিক অধিকার গাইড' : 'Citizen Rights Guide'}</span>
                </div>
                <h2 className="editorial-headline text-2xl font-bold text-[#153B3A]">
                  {lang === 'bn' ? cat.titleBn : cat.titleEn}
                </h2>
                <p className="text-sm text-[#536765] leading-relaxed">
                  {lang === 'bn' ? cat.summaryBn : cat.summaryEn}
                </p>
                <ul className="space-y-2 pt-2 text-sm text-[#153B3A]">
                  {(lang === 'bn' ? cat.pointsBn : cat.pointsEn).map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-[#007F78] mt-1">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-4 border-t border-[#DCE8E2] text-xs text-[#536765] flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-[#007F78] shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? cat.referenceBn : cat.referenceEn}</span>
              </div>
            </article>
          ))}
        </div>

        {/* Community Verification cross-link */}
        <div className="border border-[#DCE8E2] rounded-xl p-6 bg-[#F4F9F6] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h3 className="font-serif text-xl font-bold text-[#153B3A]">
              {lang === 'bn'
                ? 'মাঠপর্যায়ে সেবা প্রাপ্তি যাচাই করুন'
                : 'Did an AURA Project Reach Your Community Fairly?'}
            </h3>
            <p className="text-xs sm:text-sm text-[#536765]">
              {lang === 'bn'
                ? 'কোনো ব্যক্তিগত তথ্য ছাড়াই আপনার এলাকার প্রকল্পের বাস্তবায়ন সম্পর্কে জানান।'
                : 'Submit anonymous local delivery feedback on our Community Voice Verification Ledger—no name, phone number, or NID is ever requested or stored.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/community-voice')}
            className="px-5 py-2.5 text-xs font-semibold bg-[#007F78] hover:bg-[#006660] text-white rounded-md cursor-pointer"
          >
            {lang === 'bn' ? 'কমিউনিটি যাচাই পাতায় যান' : 'Open Community Voice Ledger'}
          </button>
        </div>
      </section>
    </div>
  );
}
