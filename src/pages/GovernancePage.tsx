import React from 'react';
import { FileText, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage } from '../components/SafeImage';
import { NakshiKanthaDivider } from '../components/NakshiKanthaDivider';

export function GovernancePage() {
  const { bootstrap, lang, navigate } = useApp();
  const legal = bootstrap?.legal;
  const policies = bootstrap?.policies || [];
  const members = legal?.executiveCommittee || [];

  return (
    <div className="bg-white">
      <section className="bg-[#F4F9F6] border-b border-[#DCE8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-[#007F78]">
            {lang === 'bn' ? 'প্রাতিষ্ঠানিক পরিচালনা ও জবাবদিহিতা' : 'Board Oversight & Institutional Safeguards'}
          </p>
          <h1 className="editorial-headline text-3xl sm:text-5xl font-bold text-[#153B3A] mt-3">
            {lang === 'bn' ? 'পরিচালনা পর্ষদ ও নীতিমালা কাঠামো' : 'Governance Directory & Safeguard Policies'}
          </h1>
          <p className="mt-4 text-base text-[#536765] max-w-3xl leading-relaxed">
            {legal?.governanceStructure ||
              'AURA Foundation is governed by a voluntary Executive Committee under strict safeguarding, anti-fraud, conflict-of-interest, and data-protection policies.'}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-[#007F78] font-semibold text-sm">
            <Users className="w-4 h-4" />
            <span>{lang === 'bn' ? 'নির্বাহী ও পরিচালনা পর্ষদ' : 'Executive Committee & Board Leadership'}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {members.map((member, idx) => (
              <article key={`${member.role}-${idx}`} className="border border-[#DCE8E2] rounded-xl overflow-hidden bg-white flex flex-col">
                <div className="h-44 bg-[#F4F9F6] border-b border-[#DCE8E2] flex items-center justify-center overflow-hidden">
                  {member.photoUrl ? (
                    <SafeImage src={member.photoUrl} alt={member.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center px-4 space-y-1">
                      <span className="inline-flex w-12 h-12 rounded-full bg-white border border-[#DCE8E2] items-center justify-center font-serif text-xl text-[#007F78] font-bold">
                        {member.name.charAt(0)}
                      </span>
                      <p className="text-[11px] font-mono text-[#536765]">Board Portrait</p>
                    </div>
                  )}
                </div>
                <div className="p-5 space-y-2 flex-1">
                  <p className="text-xs font-mono uppercase text-[#007F78]">{member.role}</p>
                  <h2 className="editorial-headline text-xl font-bold text-[#153B3A]">{member.name}</h2>
                  <p className="text-xs font-mono text-[#536765]">Term: {member.term}</p>
                  <div className="pt-1">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-mono rounded border ${
                        member.coiStatus === 'Cleared'
                          ? 'bg-[#F4F9F6] text-[#007F78] border-[#42B86B]'
                          : 'bg-[#F4F9F6] text-[#536765] border-[#DCE8E2]'
                      }`}
                    >
                      COI: {member.coiStatus || 'Pending Declaration'}
                      {member.coiDeclaredDate ? ` (${member.coiDeclaredDate})` : ''}
                    </span>
                  </div>
                  <p className="text-sm text-[#536765] leading-relaxed pt-1">{member.bio}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <NakshiKanthaDivider label="Institutional Governance & Safeguard Policies" />

        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="editorial-headline text-2xl font-bold text-[#153B3A] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#007F78]" />
              <span>Safeguarding, Anti-Fraud, Conflict-of-Interest &amp; Data Protection</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('/transparency/report-concern')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Report a Safeguarding Concern</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-[#DCE8E2] rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F9F6] border-b border-[#DCE8E2] text-xs font-mono uppercase text-[#153B3A]">
                <tr>
                  <th className="p-4">Policy Title</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Version</th>
                  <th className="p-4">Approval Status</th>
                  <th className="p-4">Approval Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE8E2]">
                {policies.map((pol) => (
                  <tr key={pol.id} className="align-top">
                    <td className="p-4">
                      <p className="font-semibold text-[#153B3A]">{pol.title}</p>
                      <p className="text-xs text-[#536765] mt-1">{pol.summary}</p>
                    </td>
                    <td className="p-4 text-xs text-[#007F78] font-medium whitespace-nowrap">{pol.category}</td>
                    <td className="p-4 text-xs font-mono whitespace-nowrap">{pol.version}</td>
                    <td className="p-4 text-xs whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded font-medium ${
                          pol.approvalStatus === 'Approved'
                            ? 'bg-[#F4F9F6] text-[#007F78] border border-[#42B86B]'
                            : 'bg-[#F4F9F6] text-[#536765] border border-[#DCE8E2]'
                        }`}
                      >
                        {pol.approvalStatus}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-mono text-[#536765] whitespace-nowrap">
                      {pol.approvalDate || 'Pending'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
