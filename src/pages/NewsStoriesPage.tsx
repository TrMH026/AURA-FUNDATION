import React, { useMemo, useState } from 'react';
import { ArrowLeft, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NewsItem } from '../shared/types';
import { EditorialPhotoFigure } from '../components/EditorialPhotoFigure';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';
import { SocialPlatformIcon } from '../components/SocialConnectBar';

const CONTENT_TYPES = ['All', 'News', 'Field Update', 'Project Story', 'Press Release', 'Event'];

export function NewsStoriesPage({ slug }: { slug?: string }) {
  const { bootstrap, lang, navigate } = useApp();
  const news = bootstrap?.news || [];

  const [typeFilter, setTypeFilter] = useState('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedArticle: NewsItem | undefined = slug
    ? news.find((n) => n.slug === slug)
    : undefined;

  const filtered = useMemo(() => {
    return news.filter((item) => typeFilter === 'All' || item.contentType === typeFilter);
  }, [news, typeFilter]);

  const handleCopyShare = (article: NewsItem) => {
    const url = `${window.location.origin}/news/${article.slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(article.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (selectedArticle) {
    const shareUrl = encodeURIComponent(`${window.location.origin}/news/${selectedArticle.slug}`);
    const shareTitle = encodeURIComponent(
      lang === 'bn' ? selectedArticle.titleBn : selectedArticle.titleEn,
    );
    const paragraphs = (lang === 'bn' ? selectedArticle.bodyBn : selectedArticle.bodyEn)
      .split('\n\n')
      .map((p) => p.trim())
      .filter(Boolean);

    return (
      <article className="bg-white">
        <div className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
            <button
              type="button"
              onClick={() => navigate('/news')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'সকল সংবাদ ও মাঠপর্যায়ের প্রতিবেদন' : 'All News & Field Stories'}</span>
            </button>
            <div className="text-xs text-[#536765] flex flex-wrap gap-2">
              <span className="font-semibold text-[#007F78]">{selectedArticle.contentType}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedArticle.publicationDate}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedArticle.location}</span>
              <span aria-hidden="true">·</span>
              <span>By {selectedArticle.author}</span>
            </div>
            <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] leading-tight">
              {lang === 'bn' ? selectedArticle.titleBn : selectedArticle.titleEn}
            </h1>
            <div className="editorial-double-rule" />
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
          <EditorialPhotoFigure
            src={selectedArticle.imageUrl}
            alt={lang === 'bn' ? selectedArticle.titleBn : selectedArticle.titleEn}
            lang={lang}
            photoPlace={selectedArticle.photoPlace || selectedArticle.location}
            photoDate={selectedArticle.photoDate || selectedArticle.publicationDate}
            isIllustration={selectedArticle.isIllustration}
            consentRecorded={selectedArticle.consentRecorded}
            aspectClassName="aspect-[16/9] w-full"
          />

          <div
            className={`${
              paragraphs.length >= 2 ? 'editorial-two-col' : 'max-w-2xl'
            } space-y-5 text-base text-[#153B3A] leading-[1.85]`}
          >
            {paragraphs.map((para, i) => (
              <p key={i} className={i === 0 ? 'editorial-dropcap' : ''}>
                {para}
              </p>
            ))}
          </div>

          <NakshiKanthaDivider label={lang === 'bn' ? 'অরা সংবাদ ডেস্ক' : 'AURA Editorial Desk'} />

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 text-xs">
            {selectedArticle.relatedProjectId ? (
              <button
                type="button"
                onClick={() => navigate(`/projects/${selectedArticle.relatedProjectId}`)}
                className="font-mono font-semibold text-[#007F78] hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'সংশ্লিষ্ট প্রকল্প:' : 'Related Project:'} {selectedArticle.relatedProjectId}
              </button>
            ) : (
              <span className="text-[#536765]">AURA Foundation Editorial Desk</span>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 text-[#536765]">
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share:</span>
              </span>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#DCE8E2] text-[#007F78] hover:border-[#007F78]"
              >
                <SocialPlatformIcon platform="facebook" className="w-3.5 h-3.5" />
                <span>Facebook</span>
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#DCE8E2] text-[#007F78] hover:border-[#007F78]"
              >
                <SocialPlatformIcon platform="linkedin" className="w-3.5 h-3.5" />
                <span>LinkedIn</span>
              </a>
              <a
                href={`https://api.whatsapp.com/send?text=${shareTitle}%20${shareUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#DCE8E2] text-[#007F78] hover:border-[#007F78]"
              >
                <SocialPlatformIcon platform="whatsapp" className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={`mailto:?subject=${shareTitle}&body=${shareUrl}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#DCE8E2] text-[#007F78] hover:border-[#007F78]"
              >
                <SocialPlatformIcon platform="email" className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopyShare(selectedArticle)}
                className="text-[#153B3A] font-medium hover:text-[#007F78] cursor-pointer ml-1"
              >
                {copiedId === selectedArticle.id ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#007F78] uppercase">
                {lang === 'bn' ? 'প্রাতিষ্ঠানিক সংবাদ ও প্রকাশনা' : 'Official Source of Truth'}
              </p>
              <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
                {lang === 'bn' ? 'সংবাদ, মাঠপর্যায়ের গল্প ও প্রেস বিজ্ঞপ্তি' : 'News, Field Stories & Press Updates'}
              </h1>
              <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
                {lang === 'bn'
                  ? 'অরা ফাউন্ডেশনের সম্পাদকীয় অনুমোদন প্রক্রিয়া ও সম্মতি-নিশ্চিত ছবির নীতিমালার আওতায় প্রকাশিত যাচাইকৃত প্রতিবেদন।'
                  : 'Verified announcements, community field notes, and institutional stories published through AURA Foundation’s editorial approval and photo consent workflow.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/field-diaries')}
              className="px-4 py-2.5 text-xs font-semibold text-[#007F78] bg-white border border-[#DCE8E2] hover:border-[#007F78] rounded-md cursor-pointer"
            >
              {lang === 'bn' ? 'মাঠ কর্মকর্তার ডায়েরি দেখুন →' : 'Read Field Officer Diaries →'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter editorial content">
            {CONTENT_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  typeFilter === t
                    ? 'bg-[#007F78] text-white'
                    : 'bg-white border border-[#DCE8E2] text-[#536765] hover:text-[#153B3A]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <NakshiKanthaDivider label={lang === 'bn' ? 'প্রকাশিত প্রতিবেদন' : 'Published Dispatches'} />
        {filtered.length === 0 ? (
          <div className="p-8 border border-[#DCE8E2] rounded-lg text-sm text-[#536765]">
            {lang === 'bn' ? 'এই বিভাগে এখনো কোনো প্রতিবেদন প্রকাশিত হয়নি।' : 'No published editorial entries in this category yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="border border-[#DCE8E2] rounded-lg overflow-hidden bg-white flex flex-col p-4 space-y-4"
              >
                <EditorialPhotoFigure
                  src={item.imageUrl}
                  alt={lang === 'bn' ? item.titleBn : item.titleEn}
                  lang={lang}
                  photoPlace={item.photoPlace || item.location}
                  photoDate={item.photoDate || item.publicationDate}
                  isIllustration={item.isIllustration}
                  consentRecorded={item.consentRecorded}
                  aspectClassName="aspect-[16/10] w-full"
                />
                <div className="flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs text-[#536765] flex flex-wrap gap-2">
                      <span className="font-semibold text-[#007F78]">{item.contentType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.publicationDate}</span>
                    </div>
                    <h2 className="editorial-headline text-xl font-bold text-[#153B3A] leading-snug">
                      {lang === 'bn' ? item.titleBn : item.titleEn}
                    </h2>
                    <p className="text-sm text-[#536765] leading-relaxed">
                      {lang === 'bn' ? item.summaryBn : item.summaryEn}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#DCE8E2] flex items-center justify-between text-xs">
                    <span className="text-[#536765]">{item.location}</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/news/${item.slug}`)}
                      className="font-semibold text-[#007F78] hover:underline cursor-pointer"
                    >
                      {lang === 'bn' ? 'বিস্তারিত পড়ুন' : 'Read Story'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
