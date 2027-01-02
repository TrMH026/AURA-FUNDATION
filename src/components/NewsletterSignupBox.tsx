import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';

export function NewsletterSignupBox() {
  const { lang } = useApp();
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await botCheckFetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, consentGiven: consent, honeypot }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not subscribe.');
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscription error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-[#DCE8E2] rounded-xl p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#F4F9F6] border border-[#DCE8E2] flex items-center justify-center shrink-0">
          <Mail className="w-5 h-5 text-[#007F78]" />
        </div>
        <div>
          <h3 className="editorial-headline text-xl font-bold text-[#153B3A]">
            {lang === 'bn' ? 'মাসিক প্রকল্প ও আর্থিক সারসংক্ষেপ' : 'Monthly Project & Financial Digest'}
          </h3>
          <p className="text-xs text-[#536765] mt-0.5">
            {lang === 'bn'
              ? 'মাসে একবার: ১টি মাঠপর্যায়ের প্রকল্প আপডেট ও ১টি আর্থিক সারসংক্ষেপ। ডাবল অপ্ট-ইন নিশ্চিতকরণ ও প্রতিটি ইমেইলে আনসাবস্ক্রাইব লিংক।'
              : 'Once a month: 1 project update + 1 financial summary. Double opt-in confirmation, only email & consent date stored, unsubscribe anytime.'}
          </p>
        </div>
      </div>

      {!saved ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-label="Leave blank"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            aria-hidden="true"
            className="hidden"
          />
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="newsletter-email-input" className="sr-only">
              {lang === 'bn' ? 'ইমেইল ঠিকানা' : 'Email address'}
            </label>
            <input
              id="newsletter-email-input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার ইমেইল ঠিকানা' : 'name@example.org'}
              className="flex-1 px-3.5 py-2.5 text-sm border border-[#DCE8E2] rounded-md bg-white text-[#153B3A]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-semibold bg-[#007F78] hover:bg-[#006660] disabled:opacity-60 text-white rounded-md cursor-pointer whitespace-nowrap"
            >
              {submitting
                ? lang === 'bn'
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Submitting...'
                : lang === 'bn'
                  ? 'সাবস্ক্রাইব করুন'
                  : 'Subscribe'}
            </button>
          </div>
          <label className="flex items-start gap-2 text-xs text-[#536765] cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 rounded border-[#DCE8E2] text-[#007F78]"
            />
            <span>
              {lang === 'bn'
                ? 'আমি মাসে একবার প্রকল্প আপডেট ও আর্থিক সারসংক্ষেপ পেতে সম্মতি দিচ্ছি (শুধু ইমেইল ও সম্মতির তারিখ সংরক্ষিত হবে)।'
                : 'I consent to receive 1 monthly project update & financial summary email (only email and consent date are stored).'}
            </span>
          </label>
          {error && <p className="text-xs text-red-700">{error}</p>}
        </form>
      ) : (
        <div role="status" className="p-4 rounded-lg bg-[#F4F9F6] border border-[#DCE8E2] text-sm flex items-start gap-2 text-[#153B3A]">
          <CheckCircle2 className="w-4 h-4 text-[#42B86B] mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{lang === 'bn' ? 'অনুরোধ সংরক্ষিত হয়েছে' : 'Request saved'}</p>
            <p className="text-xs text-[#536765] mt-1">
              {lang === 'bn'
                ? 'ইমেইলের মালিক নিশ্চিত না করা পর্যন্ত এই ঠিকানায় কোনো সারসংক্ষেপ পাঠানো হবে না।'
                : 'No digest is sent to this address until its owner confirms by email.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
