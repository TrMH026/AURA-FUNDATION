import React, { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, HelpCircle, Send, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { botCheckFetch } from '../botCheck';
import type { AiCitation } from '../shared/types';

interface QaMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: AiCitation[];
  isError?: boolean;
}

export function QaAssistantDrawer() {
  const { qaOpen, setQaOpen, lang, navigate } = useApp();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<QaMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        lang === 'bn'
          ? 'অরা ফাউন্ডেশনের প্রকাশিত প্রকল্প, নীতিমালা, নিবন্ধন ও আর্থিক তথ্য সম্পর্কে প্রশ্ন করুন। আমি কেবল প্রকাশিত পাবলিক উৎস থেকেই উত্তর দিই।'
          : 'Ask any question about AURA Foundation’s published projects, policies, registration status, or donation guidelines. I answer strictly from published public sources.',
    },
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && qaOpen) setQaOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qaOpen, setQaOpen]);

  if (!qaOpen) return null;

  const submitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMsg: QaMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await botCheckFetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: data.error || 'Public Q&A assistant is temporarily unavailable.',
            isError: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.answer,
            citations: Array.isArray(data.citations) ? data.citations : [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text:
            lang === 'bn'
              ? 'নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।'
              : 'Network error while reaching AURA Q&A service.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts =
    lang === 'bn'
      ? ['অরা কোন জেলাগুলোতে কাজ করে?', 'যাকাত তহবিল কীভাবে ব্যয় হয়?', 'নিবন্ধন ও অডিট অবস্থা কী?']
      : ['Where does AURA work?', 'How can I verify AURA registration?', 'Can I cancel a monthly gift?'];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#153B3A]/50 backdrop-blur-xs flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'অরা পাবলিক তথ্য সহায়ক' : 'AURA Public Information Assistant'}
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col border-l border-[#DCE8E2] shadow-2xl">
        <div className="px-5 py-4 bg-[#153B3A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#A7D957]" />
            <div>
              <h2 className="text-sm font-semibold">
                {lang === 'bn' ? 'অরা পাবলিক তথ্য সহায়ক' : 'AURA Public Q&A Assistant'}
              </h2>
              <p className="text-[11px] text-[#DCE8E2]">
                {lang === 'bn' ? 'কেবল প্রকাশিত পাবলিক নথি থেকে উত্তর' : 'Grounded strictly in published public records'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setQaOpen(false)}
            aria-label="Close Q&A assistant"
            className="p-1.5 text-[#DCE8E2] hover:text-white rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-2 bg-[#F4F9F6] border-b border-[#DCE8E2] flex items-center gap-2 text-[11px] text-[#536765]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#007F78] shrink-0" />
          <span>
            {lang === 'bn'
              ? 'ব্যক্তিগত দাতা, স্বেচ্ছাসেবী বা সেফগার্ডিং তথ্য কখনো সূচিতে থাকে না।'
              : 'Private donor, volunteer, submission & safeguarding records are strictly excluded.'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-lg p-3.5 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#007F78] text-white ml-8'
                  : m.isError
                    ? 'bg-red-50 border border-red-200 text-red-900 mr-4'
                    : 'bg-[#F4F9F6] border border-[#DCE8E2] text-[#153B3A] mr-4'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-[#DCE8E2] space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#536765] flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    {lang === 'bn' ? 'প্রকাশিত উৎস:' : 'Sources:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {m.citations.map((c, idx) => (
                      <button
                        key={`${c.url}-${idx}`}
                        type="button"
                        onClick={() => {
                          setQaOpen(false);
                          navigate(c.url);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-white border border-[#DCE8E2] hover:border-[#007F78] text-[#007F78] rounded cursor-pointer"
                      >
                        <span>{c.title}</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          <div className="pt-2 flex flex-wrap gap-1.5">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setQuestion(p)}
                className="px-2.5 py-1 text-xs border border-[#DCE8E2] bg-white hover:bg-[#F4F9F6] text-[#153B3A] rounded cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={submitQuestion} className="p-4 border-t border-[#DCE8E2] bg-white flex gap-2">
          <label htmlFor="qa-question-input" className="sr-only">
            {lang === 'bn' ? 'আপনার প্রশ্ন লিখুন' : 'Ask a question'}
          </label>
          <input
            id="qa-question-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={lang === 'bn' ? 'অরা সম্পর্কে প্রশ্ন লিখুন...' : 'Ask from published AURA pages...'}
            className="flex-1 px-3 py-2 text-sm border border-[#DCE8E2] rounded-md text-[#153B3A]"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label={lang === 'bn' ? 'প্রশ্ন পাঠান' : 'Send question'}
            className="px-4 py-2 bg-[#007F78] hover:bg-[#006660] disabled:opacity-50 text-white rounded-md cursor-pointer inline-flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
