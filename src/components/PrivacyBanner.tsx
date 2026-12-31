import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getPrivacyChoices, savePrivacyChoices, type PrivacyChoices } from '../privacyChoices';

const BUTTON = 'px-4 py-2 text-sm font-medium text-[#153B3A] bg-white hover:bg-[#E7F2EC] rounded-full cursor-pointer focus-visible:outline-white';

export function PrivacyBanner({ managing, onDone }: { managing: boolean; onDone: () => void }) {
  const { lang, navigate } = useApp();
  const bn = lang === 'bn';
  const [showOptions, setShowOptions] = useState(managing);
  const [choices, setChoices] = useState<PrivacyChoices>(() => getPrivacyChoices() || { fonts: false, popup: false });

  const save = (next: PrivacyChoices) => {
    savePrivacyChoices(next);
    onDone();
  };

  const options: Array<{ key: keyof PrivacyChoices; label: string }> = [
    {
      key: 'fonts',
      label: bn
        ? 'গুগল থেকে ওয়েব ফন্ট লোড করা (আপনার আইপি ঠিকানা গুগলের কাছে যায়)'
        : 'Load web fonts from Google (Google receives your IP address)',
    },
    {
      key: 'popup',
      label: bn ? 'ঘোষণা বন্ধ করেছেন তা ট্যাব বন্ধ না হওয়া পর্যন্ত মনে রাখা' : 'Remember that you closed the announcement, until you close the tab',
    },
  ];

  return (
    <section
      aria-labelledby="privacy-banner-title"
      className="fixed inset-x-0 bottom-0 z-[60] max-h-[80vh] overflow-y-auto bg-[#153B3A] text-white no-print"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 id="privacy-banner-title" className="text-lg font-medium">
            {bn ? 'আপনার গোপনীয়তার পছন্দ' : 'Your privacy choices'}
          </h2>
          <p className="text-sm">
            {bn
              ? 'আপনার অনুমতি পেলে সাইটটি ভালো অভিজ্ঞতার জন্য ব্রাউজার স্টোরেজ ও গুগল ফন্ট ব্যবহার করে। এগুলো ছাড়াও সাইট চলে।'
              : 'With your permission, this site uses browser storage and Google Fonts to enhance your experience beyond necessary core functionality.'}{' '}
            <button type="button" onClick={() => navigate('/privacy')} className="underline cursor-pointer focus-visible:outline-white">
              {bn ? 'গোপনীয়তা নীতি' : 'Privacy policy'}
            </button>
          </p>
          {showOptions && (
            <fieldset className="pt-2 space-y-2 text-sm">
              <legend className="sr-only">{bn ? 'ঐচ্ছিক পছন্দ' : 'Optional choices'}</legend>
              {options.map(({ key, label }) => (
                <label key={key} className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={choices[key]}
                    onChange={(e) => setChoices({ ...choices, [key]: e.target.checked })}
                    className="mt-0.5 w-4 h-4 shrink-0 focus-visible:outline-white"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button type="button" onClick={() => save({ fonts: true, popup: true })} className={BUTTON}>
            {bn ? 'সম্মতি দিন' : 'Accept'}
          </button>
          <button type="button" onClick={() => save({ fonts: false, popup: false })} className={BUTTON}>
            {bn ? 'প্রত্যাখ্যান' : 'Decline'}
          </button>
          <button type="button" onClick={() => (showOptions ? save(choices) : setShowOptions(true))} className={BUTTON}>
            {showOptions ? (bn ? 'পছন্দ সংরক্ষণ' : 'Save choices') : bn ? 'পছন্দ ঠিক করুন' : 'Manage choices'}
          </button>
        </div>
      </div>
    </section>
  );
}
