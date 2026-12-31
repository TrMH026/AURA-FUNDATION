import React from 'react';
import { Calendar, MapPin, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EditorialPhotoFigure } from '../components/EditorialPhotoFigure';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

export function FieldDiariesPage() {
  const { bootstrap, lang, navigate } = useApp();
  const diaries = bootstrap?.fieldDiaries || [];
  const projects = bootstrap?.projects || [];

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn' ? 'রিভিউ → অনুমোদন → প্রকাশ workflow' : 'Reviewed & Approved Officer Field Dispatches'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'মাঠপর্যায়ের ডায়েরি (Field Diaries)' : 'Field Diaries from Project Officers'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            Dated bilingual field dispatches written by AURA project officers and verified through our editorial approval workflow.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {diaries.length === 0 ? (
          <div className="p-10 text-center border border-[#DCE8E2] rounded-xl bg-[#F4F9F6] text-sm text-[#536765]">
            No field diaries have been published yet.
          </div>
        ) : (
          diaries.map((diary, idx) => {
            const project = projects.find((p) => p.projectId === diary.projectId);
            return (
              <React.Fragment key={diary.id}>
                <article className="space-y-5">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#536765]">
                    <span className="inline-flex items-center gap-1 text-[#007F78] font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{diary.entryDate}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{diary.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      <span>{diary.officerName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${diary.projectId}`)}
                      className="text-[#007F78] hover:underline cursor-pointer"
                    >
                      Passport: {diary.projectId}
                    </button>
                  </div>

                  <h2 className="editorial-headline text-3xl sm:text-4xl font-bold text-[#153B3A]">
                    {lang === 'bn' ? diary.titleBn : diary.titleEn}
                  </h2>

                  {project && (
                    <p className="text-xs text-[#536765]">
                      Program: {lang === 'bn' ? project.titleBn : project.titleEn}
                    </p>
                  )}

                  {diary.imageUrl && (
                    <EditorialPhotoFigure
                      src={diary.imageUrl}
                      alt={lang === 'bn' ? diary.titleBn : diary.titleEn}
                      lang={lang}
                      photoPlace={diary.photoPlace}
                      photoDate={diary.photoDate}
                      isIllustration={diary.isIllustration}
                      consentRecorded={diary.consentRecorded}
                      aspectClassName="aspect-[16/9] w-full"
                    />
                  )}

                  <div className="editorial-two-col text-base text-[#153B3A] leading-relaxed">
                    <p className="editorial-dropcap">
                      {lang === 'bn' ? diary.bodyBn : diary.bodyEn}
                    </p>
                  </div>
                </article>
                {idx < diaries.length - 1 && <NakshiKanthaDivider />}
              </React.Fragment>
            );
          })
        )}
      </section>
    </div>
  );
}
