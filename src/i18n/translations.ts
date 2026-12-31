import type { Language } from '../shared/types';

export const MOA_OBJECTIVES: Array<{ id: number; en: string; bn: string; summaryEn: string; summaryBn: string }> = [
  {
    id: 1,
    en: 'Humanitarian Assistance',
    bn: 'মানবিক সহায়তা',
    summaryEn: 'Timely, dignified relief and coordinated community support for vulnerable households during crises.',
    summaryBn: 'সংকটকালে ঝুঁকিপূর্ণ পরিবারের জন্য সময়োপযোগী ও মর্যাদাপূর্ণ মানবিক সহায়তা।',
  },
  {
    id: 2,
    en: 'Education & Literacy',
    bn: 'শিক্ষা ও সাক্ষরতা',
    summaryEn: 'Expanding equitable foundational literacy, learning resources, and lifelong knowledge access.',
    summaryBn: 'সবার জন্য সমান মৌলিক সাক্ষরতা, শিক্ষা উপকরণ এবং জ্ঞানচর্চার সুযোগ সম্প্রসারণ।',
  },
  {
    id: 3,
    en: 'Culture & Heritage',
    bn: 'সংস্কৃতি ও ঐতিহ্য',
    summaryEn: 'Preserving inclusive local heritage, community arts, and shared cultural identity across Bangladesh.',
    summaryBn: 'বাংলাদেশের অন্তর্ভুক্তিমূলক ঐতিহ্য, লোকশিল্প ও সামাজিক সাংস্কৃতিক সম্প্রীতি সংরক্ষণ।',
  },
  {
    id: 4,
    en: 'Environmental & Climate Justice',
    bn: 'পরিবেশ ও জলবায়ু ন্যায়বিচার',
    summaryEn: 'Promoting ecological restoration, native afforestation, and climate resilience for frontline communities.',
    summaryBn: 'পরিবেশ সুরক্ষা, দেশীয় বৃক্ষরোপণ এবং জলবায়ু ঝুঁকিপূর্ণ জনগোষ্ঠীর সহনশীলতা বৃদ্ধি।',
  },
  {
    id: 5,
    en: 'Disaster Preparedness',
    bn: 'দুর্যোগ প্রস্তুতি',
    summaryEn: 'Strengthening local early-warning awareness, community resilience plans, and rapid response readiness.',
    summaryBn: 'স্থানীয় পর্যায়ে আগাম সতর্কতা সচেতনতা ও কমিউনিটি দুর্যোগ প্রস্তুতি শক্তিশালীকরণ।',
  },
  {
    id: 6,
    en: 'Economic Empowerment',
    bn: 'অর্থনৈতিক ক্ষমতায়ন',
    summaryEn: 'Building sustainable livelihoods, cooperative enterprise literacy, and equitable income pathways.',
    summaryBn: 'টেকসই জীবিকা, সমবায় উদ্যোগ এবং ন্যায্য অর্থনৈতিক সুযোগ তৈরি।',
  },
  {
    id: 7,
    en: 'Youth Development',
    bn: 'যুব উন্নয়ন',
    summaryEn: 'Equipping young citizens with ethical leadership, practical skills, and civic participation avenues.',
    summaryBn: 'তরুণদের নৈতিক নেতৃত্ব, ব্যবহারিক দক্ষতা এবং সামাজিক অংশগ্রহণে সম্পৃক্ত করা।',
  },
  {
    id: 8,
    en: 'Workers’ Rights',
    bn: 'শ্রমিকদের অধিকার',
    summaryEn: 'Advocating fair treatment, workplace safety awareness, and dignity for formal and informal workers.',
    summaryBn: 'আনুষ্ঠানিক ও অনানুষ্ঠানিক শ্রমিকদের ন্যায্য অধিকার, কর্মক্ষেত্রের নিরাপত্তা ও মর্যাদা নিশ্চিতকরণ।',
  },
  {
    id: 9,
    en: 'Gender Equality',
    bn: 'লিঙ্গ সমতা',
    summaryEn: 'Advancing equal representation, safety, and economic agency for women and marginalized voices.',
    summaryBn: 'নারী ও প্রান্তিক জনগোষ্ঠীর সমান অধিকার, নিরাপত্তা এবং অর্থনৈতিক স্বনির্ভরতা বৃদ্ধি।',
  },
  {
    id: 10,
    en: 'Digital Innovation',
    bn: 'ডিজিটাল উদ্ভাবন',
    summaryEn: 'Bridging the digital divide through practical digital literacy, safe civic tech, and open reporting.',
    summaryBn: 'ব্যবহারিক ডিজিটাল দক্ষতা, নিরাপদ প্রযুক্তি ও স্বচ্ছ ডিজিটাল প্রতিবেদনের প্রসার।',
  },
  {
    id: 11,
    en: 'Accessible Healthcare',
    bn: 'সহজলভ্য স্বাস্থ্যসেবা',
    summaryEn: 'Supporting preventive health awareness, maternal wellbeing, and referral linkages for rural families.',
    summaryBn: 'প্রতিরোধমূলক স্বাস্থ্য সচেতনতা, মাতৃকল্যাণ এবং গ্রামীণ স্বাস্থ্যসেবা সংযোগ বৃদ্ধি।',
  },
  {
    id: 12,
    en: 'Community Development',
    bn: 'কমিউনিটি উন্নয়ন',
    summaryEn: 'Fostering unity, participatory needs assessment, and locally owned long-term social advancement.',
    summaryBn: 'সামাজিক ঐক্য, অংশগ্রহণমূলক চাহিদা নিরূপণ এবং স্থানীয় নেতৃত্বাধীন টেকসই উন্নয়ন।',
  },
];

export const PROGRAM_PILLARS = [
  {
    slug: 'humanitarian-disaster-resilience',
    titleEn: 'Humanitarian Assistance & Disaster Resilience',
    titleBn: 'মানবিক সহায়তা ও দুর্যোগ সহনশীলতা',
    sdgReadiness: 'SDG 1 · SDG 11 · SDG 13 (Alignment Framework)',
    descriptionEn:
      'Preparedness planning, community vulnerability mapping, and dignified humanitarian coordination built around local community committees.',
    descriptionBn:
      'স্থানীয় কমিউনিটি কমিটির সাথে দুর্যোগ প্রস্তুতি পরিকল্পনা, ঝুঁকি চিহ্নিতকরণ এবং মর্যাদাপূর্ণ মানবিক সমন্বয়।',
    imageUrl: '/src/assets/images/hero_climate_resilience_1795800126185.jpg',
  },
  {
    slug: 'education-literacy-knowledge',
    titleEn: 'Education, Literacy & Knowledge',
    titleBn: 'শিক্ষা, সাক্ষরতা ও জ্ঞান',
    sdgReadiness: 'SDG 4 · SDG 10 (Alignment Framework)',
    descriptionEn:
      'Community learning circles, free Bangla and numeracy workbooks, and inclusive educational support for children from underserved families.',
    descriptionBn:
      'সুবিধাবঞ্চিত পরিবারের শিশুদের জন্য কমিউনিটি লার্নিং সার্কেল, বিনামূল্যে শিক্ষা উপকরণ এবং অন্তর্ভুক্তিমূলক শিক্ষা সহায়তা।',
    imageUrl: '/src/assets/images/hero_community_education_1795800126023.jpg',
  },
  {
    slug: 'environment-climate-justice',
    titleEn: 'Environment & Climate Justice',
    titleBn: 'পরিবেশ ও জলবায়ু ন্যায়বিচার',
    sdgReadiness: 'SDG 13 · SDG 15 (Alignment Framework)',
    descriptionEn:
      'Native riverbank afforestation, salinity-adaptation awareness, and transparent survival-rate tracking with coastal stewards.',
    descriptionBn:
      'নদী তীরবর্তী দেশীয় বৃক্ষরোপণ, লবণাক্ততা মোকাবিলা সচেতনতা এবং স্বচ্ছ পর্যবেক্ষণ কার্যক্রম।',
    imageUrl: '/src/assets/images/hero_climate_resilience_1795800126185.jpg',
  },
  {
    slug: 'sustainable-livelihoods',
    titleEn: 'Sustainable Livelihoods & Economic Empowerment',
    titleBn: 'টেকসই জীবিকা ও অর্থনৈতিক ক্ষমতায়ন',
    sdgReadiness: 'SDG 1 · SDG 8 (Alignment Framework)',
    descriptionEn:
      'Cooperative bookkeeping literacy, fair-pricing skills, and ethical enterprise development for women artisans and rural households.',
    descriptionBn:
      'নারী কারুশিল্পী ও গ্রামীণ পরিবারের জন্য সমবায় হিসাবরক্ষণ, ন্যায্য মূল্যায়ন এবং টেকসই উদ্যোক্তা উন্নয়ন।',
    imageUrl: '/src/assets/images/project_livelihoods_craft_1795800124521.jpg',
  },
  {
    slug: 'human-rights-gender-workers',
    titleEn: 'Human Rights, Gender Equality & Workers’ Rights',
    titleBn: 'মানবাধিকার, লিঙ্গ সমতা ও শ্রমিক অধিকার',
    sdgReadiness: 'SDG 5 · SDG 8 · SDG 16 (Alignment Framework)',
    descriptionEn:
      'Rights awareness dialogues, workplace safety literacy, gender-inclusive leadership, and strict safeguarding accountability.',
    descriptionBn:
      'অধিকার সচেতনতা সংলাপ, কর্মক্ষেত্রের নিরাপত্তা শিক্ষা, লিঙ্গ-সমতাভিত্তিক নেতৃত্ব এবং কঠোর সেফগার্ডিং জবাবদিহিতা।',
    imageUrl: '/src/assets/images/project_livelihoods_craft_1795800124521.jpg',
  },
  {
    slug: 'youth-digital-innovation',
    titleEn: 'Youth Empowerment & Digital Innovation',
    titleBn: 'যুব ক্ষমতায়ন ও ডিজিটাল উদ্ভাবন',
    sdgReadiness: 'SDG 4 · SDG 8 · SDG 9 (Alignment Framework)',
    descriptionEn:
      'Practical digital productivity workshops, online safety education, and civic volunteer leadership for Bangladeshi youth.',
    descriptionBn:
      'তরুণদের জন্য ব্যবহারিক ডিজিটাল দক্ষতা প্রশিক্ষণ, অনলাইন নিরাপত্তা শিক্ষা এবং স্বেচ্ছাসেবী নেতৃত্ব বিকাশ।',
    imageUrl: '/src/assets/images/project_youth_digital_1795800128102.jpg',
  },
  {
    slug: 'healthcare-community-wellbeing',
    titleEn: 'Healthcare & Community Wellbeing',
    titleBn: 'স্বাস্থ্যসেবা ও কমিউনিটি কল্যাণ',
    sdgReadiness: 'SDG 3 (Alignment Framework)',
    descriptionEn:
      'Preventive community health awareness camps, maternal nutrition sessions, and structured referrals to public health facilities.',
    descriptionBn:
      'প্রতিরোধমূলক স্বাস্থ্য সচেতনতা ক্যাম্প, মাতৃপুষ্টি সেশন এবং সরকারি স্বাস্থ্যকেন্দ্রে সুশৃঙ্খল রেফারেল সহায়তা।',
    imageUrl: '/src/assets/images/hero_health_clinic_1795800158836.jpg',
  },
  {
    slug: 'culture-heritage-arts',
    titleEn: 'Culture, Heritage & Arts',
    titleBn: 'সংস্কৃতি, ঐতিহ্য ও শিল্পকলা',
    sdgReadiness: 'SDG 11 · SDG 16 (Alignment Framework)',
    descriptionEn:
      'Celebrating shared heritage, rural artisan traditions, and community dialogue that strengthens unity across generations.',
    descriptionBn:
      'ঐতিহ্যবাহী কারুশিল্প, স্থানীয় সংস্কৃতি এবং প্রজন্মের পর প্রজন্ম সামাজিক ঐক্য ও সম্প্রীতি চর্চা।',
    imageUrl: '/src/assets/images/project_livelihoods_craft_1795800124521.jpg',
  },
];

export const DEVELOPMENT_STEPS = [
  {
    num: '01',
    en: 'Community Needs Assessment',
    bn: 'কমিউনিটি চাহিদা নিরূপণ',
    detailEn: 'Participatory listening with local families, educators, and elders before designing any intervention.',
    detailBn: 'যেকোনো প্রকল্প শুরুর আগে স্থানীয় পরিবার, শিক্ষক ও প্রবীণদের সাথে অংশগ্রহণমূলক আলোচনা।',
  },
  {
    num: '02',
    en: 'Project Planning',
    bn: 'প্রকল্প পরিকল্পনা',
    detailEn: 'Assigning a unique Project ID, clear objectives, safeguarding protocols, and transparent budgets.',
    detailBn: 'স্বতন্ত্র প্রজেক্ট আইডি, সুস্পষ্ট লক্ষ্য, সেফগার্ডিং নীতি এবং স্বচ্ছ বাজেট নির্ধারণ।',
  },
  {
    num: '03',
    en: 'Partnership & Resource Mobilization',
    bn: 'অংশীদারিত্ব ও সম্পদ সংগ্রহ',
    detailEn: 'Ethical fundraising, institutional grants, and verified local collaborations with zero fabricated claims.',
    detailBn: 'নৈতিক তহবিল সংগ্রহ, প্রাতিষ্ঠানিক অনুদান এবং যাচাইকৃত স্থানীয় অংশীদারিত্ব গড়ে তোলা।',
  },
  {
    num: '04',
    en: 'Implementation',
    bn: 'বাস্তবায়ন',
    detailEn: 'Delivering community-led activities with documented procurement, milestone tracking, and dignity.',
    detailBn: 'স্বচ্ছ ক্রয় প্রক্রিয়া, মাইলফলক পর্যবেক্ষণ এবং মর্যাদার সাথে মাঠপর্যায়ের কার্যক্রম বাস্তবায়ন।',
  },
  {
    num: '05',
    en: 'Monitoring & Evaluation',
    bn: 'পর্যবেক্ষণ ও মূল্যায়ন',
    detailEn: 'Measuring distinct Output and Outcome indicators while safeguarding beneficiary privacy.',
    detailBn: 'উপকারভোগীদের গোপনীয়তা রক্ষা করে স্বতন্ত্র আউটপুট ও আউটকাম সূচক মূল্যায়ন।',
  },
  {
    num: '06',
    en: 'Reporting & Learning',
    bn: 'প্রতিবেদন ও শিক্ষা গ্রহণ',
    detailEn: 'Publishing verified project updates, financial summaries, and honest lessons learned publicly.',
    detailBn: 'যাচাইকৃত প্রকল্প আপডেট, আর্থিক সারসংক্ষেপ এবং অর্জিত শিক্ষা সর্বসাধারণের জন্য প্রকাশ।',
  },
];

export const UI_COPY: Record<
  Language,
  {
    brandOfficial: string;
    primaryTagline: string;
    secondaryTagline: string;
    missionHeading: string;
    missionText: string;
    nav: {
      about: string;
      ourWork: string;
      projects: string;
      impact: string;
      transparency: string;
      news: string;
      getInvolved: string;
      donate: string;
      contact: string;
      verify: string;
      reportConcern: string;
      admin: string;
    };
    sections: {
      impactGlance: string;
      featuredProjects: string;
      latestActivities: string;
      currentCampaign: string;
      devApproach: string;
      partners: string;
      latestReports: string;
      getInvolved: string;
    };
    buttons: {
      viewProject: string;
      supportProject: string;
      readMore: string;
      donateNow: string;
      verifyAura: string;
      reportConcern: string;
      allProjects: string;
      viewAllReports: string;
      exportCsv: string;
      printDocument: string;
    };
    honesty: {
      reportingInProgress: string;
      pendingEntry: string;
      noVerifiedPartnersYet: string;
      partnerPolicyText: string;
    };
  }
> = {
  en: {
    brandOfficial: 'Action for Unity, Rights & Advancement Foundation',
    primaryTagline: 'Working Together for a Fairer, Safer, and Stronger Society.',
    secondaryTagline: 'Practical Action. Open Reporting.',
    missionHeading: 'Our Mission',
    missionText:
      'Supporting community dignity, equal rights, and lasting local progress through open, accountable work.',
    nav: {
      about: 'About',
      ourWork: 'Our Work',
      projects: 'Projects',
      impact: 'Impact & Reports',
      transparency: 'Transparency',
      news: 'News & Stories',
      getInvolved: 'Get Involved',
      donate: 'Donate',
      contact: 'Contact',
      verify: 'Verify AURA',
      reportConcern: 'Report a Concern',
      admin: 'Admin Portal',
    },
    sections: {
      impactGlance: 'Verified Results So Far',
      featuredProjects: 'Featured Projects',
      latestActivities: 'Recent Field Updates',
      currentCampaign: 'Priority Campaign',
      devApproach: 'How We Work',
      partners: 'Approved Partners',
      latestReports: 'Latest Reports & Official Documents',
      getInvolved: 'Get Involved with AURA Foundation',
    },
    buttons: {
      viewProject: 'View Project',
      supportProject: 'Support Project',
      readMore: 'Read More',
      donateNow: 'Donate Securely',
      verifyAura: 'Check Registration & Audits',
      reportConcern: 'Report a Concern',
      allProjects: 'Explore All Projects',
      viewAllReports: 'Open Document Library',
      exportCsv: 'Download CSV',
      printDocument: 'Print / Save PDF',
    },
    honesty: {
      reportingInProgress: 'Reporting in progress',
      pendingEntry: 'Pending verification',
      noVerifiedPartnersYet: 'No partner organizations listed yet.',
      partnerPolicyText:
        'We only display partners and supporters who have signed an agreement and approved public listing. No placeholder logos or unverified claims are ever shown.',
    },
  },
  bn: {
    brandOfficial: 'অ্যাকশন ফর ইউনিটি, রাইটস অ্যান্ড অ্যাডভান্সমেন্ট ফাউন্ডেশন',
    primaryTagline: 'একটি ন্যায্য, নিরাপদ ও সবার জন্য কল্যাণকর সমাজ গড়তে একসাথে।',
    secondaryTagline: 'বাস্তব উদ্যোগ। স্বচ্ছ প্রতিবেদন।',
    missionHeading: 'আমাদের লক্ষ্য',
    missionText:
      'স্থানীয় মানুষের অংশগ্রহণ ও স্বচ্ছ কাজের মাধ্যমে সবার মর্যাদা, অধিকার ও টেকসই উন্নয়ন নিশ্চিত করা।',
    nav: {
      about: 'আমাদের সম্পর্কে',
      ourWork: 'আমাদের কাজ',
      projects: 'প্রকল্পসমূহ',
      impact: 'প্রভাব ও প্রতিবেদন',
      transparency: 'স্বচ্ছতা',
      news: 'সংবাদ ও গল্প',
      getInvolved: 'যুক্ত হোন',
      donate: 'দান করুন',
      contact: 'যোগাযোগ',
      verify: 'অরা যাচাই করুন',
      reportConcern: 'অভিযোগ জানান',
      admin: 'অ্যাডমিন পোর্টাল',
    },
    sections: {
      impactGlance: 'এ পর্যন্ত যাচাইকৃত ফলাফল',
      featuredProjects: 'উল্লেখযোগ্য প্রকল্পসমূহ',
      latestActivities: 'সাম্প্রতিক মাঠপর্যায়ের অগ্রগতি',
      currentCampaign: 'অগ্রাধিকার ক্যাম্পেইন',
      devApproach: 'আমরা কীভাবে কাজ করি',
      partners: 'অনুমোদিত অংশীদার',
      latestReports: 'সাম্প্রতিক প্রতিবেদন ও নথিপত্র',
      getInvolved: 'অরা ফাউন্ডেশনের সাথে যুক্ত হোন',
    },
    buttons: {
      viewProject: 'প্রকল্প দেখুন',
      supportProject: 'প্রকল্পে সহায়তা করুন',
      readMore: 'বিস্তারিত পড়ুন',
      donateNow: 'নিরাপদে দান করুন',
      verifyAura: 'নিবন্ধন ও অডিট দেখুন',
      reportConcern: 'গোপন অভিযোগ জানান',
      allProjects: 'সব প্রকল্প দেখুন',
      viewAllReports: 'নথিপত্র লাইব্রেরি দেখুন',
      exportCsv: 'সিএসভি ডাউনলোড',
      printDocument: 'প্রিন্ট / পিডিএফ সংরক্ষণ',
    },
    honesty: {
      reportingInProgress: 'প্রতিবেদন তৈরি হচ্ছে',
      pendingEntry: 'যাচাই প্রক্রিয়াধীন',
      noVerifiedPartnersYet: 'এখনো কোনো অংশীদার প্রতিষ্ঠানের নাম প্রকাশিত হয়নি।',
      partnerPolicyText:
        'আমরা কেবল আনুষ্ঠানিক সম্মতি ও চুক্তি থাকা অংশীদার ও দাতাদের নামই প্রকাশ করি। কোনো অযাচাইকৃত সংযোগ বা কাল্পনিক লোগো এখানে দেখানো হয় না।',
    },
  },
};
