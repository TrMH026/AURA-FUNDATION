import React, { useRef, useState } from 'react';
import { Eye, EyeOff, FileText, Trash2, Upload, Video } from 'lucide-react';
import { SocialConnectBar } from '../SocialConnectBar';
import type {
  AdminRole,
  AdminUser,
  DocumentItem,
  FundingOpportunity,
  GalleryVideoItem,
  LegalProfile,
  NewsItem,
  PartnerItem,
  PolicyItem,
  Project,
  UploadedFileItem,
  WorkflowStatus,
} from '../../shared/types';
import type { AdminFetchFn, UploadFileFn } from './AdminProgramsTabs';
import { MediaPickerField } from './MediaPickerField';

const DOC_CATEGORIES: DocumentItem['category'][] = [
  'Annual Reports',
  'Activity Reports',
  'Financial Reports',
  'Audit Reports',
  'Project Proposals',
  'Research Papers',
  'Policy Documents',
  'Organizational Profile',
  'Registration Documents',
  'Press Releases',
];

const ALL_ROLES: AdminRole[] = [
  'Super Administrator',
  'Executive/Approver',
  'Program Manager',
  'Finance Officer',
  'Communications Officer',
  'Project Officer',
  'Volunteer/Contributor',
];

interface SharedContentProps {
  adminFetch: AdminFetchFn;
  onUploadFile: UploadFileFn;
  uploads: UploadedFileItem[];
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}

/* ============================================================================
 * 6. DOCUMENTS & PDF LIBRARY TAB
 * ========================================================================== */
const EMPTY_DOC_FORM = {
  id: '',
  title: '',
  category: 'Organizational Profile' as DocumentItem['category'],
  publicationDate: new Date().toISOString().slice(0, 10),
  reportingPeriod: 'FY 2026–2027',
  version: 'v1.0',
  fileSize: 'PDF Document',
  language: 'Bilingual' as DocumentItem['language'],
  status: 'Published' as WorkflowStatus,
  summary: '',
  fileName: '',
  fileUrl: '',
  confidential: false,
  projectId: '',
};

export function DocumentsTab({
  documents,
  projects,
  adminFetch,
  onUploadFile,
  uploads,
  setStatusMsg,
  setErrMsg,
}: SharedContentProps & { documents: DocumentItem[]; projects: Project[] }) {
  const [form, setForm] = useState(EMPTY_DOC_FORM);
  const formRef = useRef<HTMLFormElement>(null);

  const focusForm = () => {
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">Reports &amp; PDF Document Library ({documents.length})</h2>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_DOC_FORM);
              focusForm();
            }}
            className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
          >
            + New Document
          </button>
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {documents.map((doc) => (
            <div key={doc.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div>
                <div className="font-semibold text-[#153B3A]">{doc.title}</div>
                <div className="text-xs text-[#536765]">
                  {doc.category} · {doc.version} · {doc.status} {doc.confidential ? '· Confidential' : ''}
                  {doc.fileUrl ? ' · PDF Attached' : ''}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                {doc.fileUrl && (
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#153B3A] hover:underline"
                  >
                    Open PDF
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: doc.id,
                      title: doc.title,
                      category: doc.category,
                      publicationDate: doc.publicationDate,
                      reportingPeriod: doc.reportingPeriod,
                      version: doc.version,
                      fileSize: doc.fileSize,
                      language: doc.language,
                      status: doc.status,
                      summary: doc.summary,
                      fileName: doc.fileName,
                      fileUrl: doc.fileUrl || '',
                      confidential: doc.confidential,
                      projectId: doc.projectId || '',
                    });
                    focusForm();
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/documents/${encodeURIComponent(doc.id)}`, { method: 'DELETE' });
                      setStatusMsg(`Deleted document ${doc.id}.`);
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
                    }
                  }}
                  className="text-red-700 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form
        ref={formRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/documents', {
              method: 'POST',
              body: JSON.stringify(form),
            });
            setStatusMsg('Document saved to repository.');
            setForm(EMPTY_DOC_FORM);
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${form.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {form.id ? 'Edit Document / PDF Record' : 'Upload & Publish Document / PDF'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_DOC_FORM)}
              className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <MediaPickerField
          id="doc-pdf-url"
          label="PDF File Upload or URL"
          kind="pdf"
          value={form.fileUrl}
          uploads={uploads}
          onUploadFile={onUploadFile}
          onChange={(url, uploaded) =>
            setForm((prev) => ({
              ...prev,
              fileUrl: url,
              fileName: uploaded ? uploaded.originalName : prev.fileName,
              fileSize: uploaded
                ? `${Math.max(1, Math.round(uploaded.sizeBytes / 1024))} KB`
                : prev.fileSize,
            }))
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Document Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as DocumentItem['category'] })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {DOC_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            placeholder="Reporting Period (e.g. FY 2026–2027)"
            value={form.reportingPeriod}
            onChange={(e) => setForm({ ...form, reportingPeriod: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Version (e.g. v1.0)"
            value={form.version}
            onChange={(e) => setForm({ ...form, version: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Language"
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value as DocumentItem['language'] })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="Bilingual">Bilingual</option>
            <option value="English">English</option>
            <option value="Bangla">Bangla</option>
          </select>
          <select
            aria-label="Linked Project"
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="">Foundation-wide (No single project)</option>
            {projects.map((p) => (
              <option key={p.projectId} value={p.projectId}>
                {p.projectId}
              </option>
            ))}
          </select>
        </div>
        <textarea
          rows={3}
          placeholder="Document Summary"
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <div className="flex flex-wrap items-center gap-6 text-xs font-semibold">
          <select
            aria-label="Document Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as WorkflowStatus })}
            className="px-3 py-2 text-xs border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
            <option value="Archived">Archived</option>
          </select>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.confidential}
              onChange={(e) => setForm({ ...form, confidential: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Internal / Confidential Only</span>
          </label>
        </div>
        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
        >
          Save Document Record
        </button>
      </form>
    </div>
  );
}

/* ============================================================================
 * 7. NEWS & EDITORIAL TAB (EDIT / DELETE / PHOTO UPLOAD)
 * ========================================================================== */
const EMPTY_NEWS_FORM = {
  id: '',
  titleEn: '',
  titleBn: '',
  contentType: 'News',
  location: 'Dhaka, Bangladesh',
  publicationDate: new Date().toISOString().slice(0, 10),
  summaryEn: '',
  summaryBn: '',
  bodyEn: '',
  bodyBn: '',
  imageUrl: '/src/assets/images/hero_community_education_1795800126023.jpg',
  relatedProjectId: 'AURA-EDU-2027-001',
  status: 'Published' as WorkflowStatus,
  photoPlace: 'Dhaka, Bangladesh',
  photoDate: new Date().toISOString().slice(0, 10),
  consentRecorded: false,
  isIllustration: false,
};

export function NewsTab({
  news,
  projects,
  adminFetch,
  onUploadFile,
  uploads,
  setStatusMsg,
  setErrMsg,
}: SharedContentProps & { news: NewsItem[]; projects: Project[] }) {
  const [form, setForm] = useState(EMPTY_NEWS_FORM);
  const formRef = useRef<HTMLFormElement>(null);

  const focusForm = () => {
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">Published &amp; Draft Editorial Items ({news.length})</h2>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_NEWS_FORM);
              focusForm();
            }}
            className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
          >
            + New Article
          </button>
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {news.map((n) => (
            <div key={n.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div>
                <div className="font-semibold text-[#153B3A]">{n.titleEn}</div>
                <div className="text-xs text-[#536765]">
                  {n.contentType} · {n.status} · {n.publicationDate} · {n.location}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: n.id,
                      titleEn: n.titleEn,
                      titleBn: n.titleBn,
                      contentType: n.contentType,
                      location: n.location,
                      publicationDate: n.publicationDate,
                      summaryEn: n.summaryEn,
                      summaryBn: n.summaryBn,
                      bodyEn: n.bodyEn,
                      bodyBn: n.bodyBn,
                      imageUrl: n.imageUrl,
                      relatedProjectId: n.relatedProjectId || '',
                      status: n.status,
                      photoPlace: n.photoPlace || n.location,
                      photoDate: n.photoDate || n.publicationDate,
                      consentRecorded: Boolean(n.consentRecorded),
                      isIllustration: Boolean(n.isIllustration),
                    });
                    focusForm();
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/news/${encodeURIComponent(n.id)}`, { method: 'DELETE' });
                      setStatusMsg(`Deleted editorial item ${n.id}.`);
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
                    }
                  }}
                  className="text-red-700 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form
        ref={formRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/news', {
              method: 'POST',
              body: JSON.stringify(form),
            });
            setStatusMsg('Editorial article saved.');
            setForm(EMPTY_NEWS_FORM);
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${form.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {form.id ? 'Edit Editorial Item' : 'Publish News or Field Story'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_NEWS_FORM)}
              className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Title (English) *"
            value={form.titleEn}
            onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Title (Bangla)"
            value={form.titleBn}
            onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Content Type"
            value={form.contentType}
            onChange={(e) => setForm({ ...form, contentType: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="News">News</option>
            <option value="Field Update">Field Update</option>
            <option value="Project Story">Project Story</option>
            <option value="Press Release">Press Release</option>
            <option value="Event">Event</option>
          </select>
          <select
            aria-label="Workflow status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as WorkflowStatus })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="Draft">Draft</option>
            <option value="Review">Review</option>
            <option value="Approved">Approved</option>
            <option value="Published">Published</option>
          </select>
          <input
            placeholder="Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Related Project"
            value={form.relatedProjectId}
            onChange={(e) => setForm({ ...form, relatedProjectId: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            <option value="">No linked project</option>
            {projects.map((p) => (
              <option key={p.projectId} value={p.projectId}>
                {p.projectId}
              </option>
            ))}
          </select>
        </div>

        <MediaPickerField
          id="news-img"
          label="Featured Article Photo"
          kind="image"
          value={form.imageUrl}
          uploads={uploads}
          onUploadFile={onUploadFile}
          onChange={(url) => setForm({ ...form, imageUrl: url })}
        />

        <div className="p-3.5 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md space-y-3">
          <div className="text-xs font-semibold text-[#153B3A]">Article Photo Consent &amp; Attribution Policy (Required to Publish)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              placeholder="Photo Place"
              value={form.photoPlace}
              onChange={(e) => setForm({ ...form, photoPlace: e.target.value })}
              className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
            />
            <input
              type="date"
              aria-label="News Photo Date"
              value={form.photoDate}
              onChange={(e) => setForm({ ...form, photoDate: e.target.value })}
              className="px-3 py-1.5 text-xs bg-white border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#153B3A]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.consentRecorded}
                onChange={(e) => setForm({ ...form, consentRecorded: e.target.checked })}
                className="w-4 h-4 accent-[#007F78]"
              />
              <span>Consent recorded</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isIllustration}
                onChange={(e) => setForm({ ...form, isIllustration: e.target.checked })}
                className="w-4 h-4 accent-[#007F78]"
              />
              <span>Illustrative image (badge as &ldquo;Illustration&rdquo;)</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            placeholder="Summary (English)"
            value={form.summaryEn}
            onChange={(e) => setForm({ ...form, summaryEn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Summary (Bangla)"
            value={form.summaryBn}
            onChange={(e) => setForm({ ...form, summaryBn: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <textarea
          rows={4}
          required
          placeholder="Full Editorial Body (English) *"
          value={form.bodyEn}
          onChange={(e) => setForm({ ...form, bodyEn: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <textarea
          rows={3}
          placeholder="Full Editorial Body (Bangla)"
          value={form.bodyBn}
          onChange={(e) => setForm({ ...form, bodyBn: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          {form.id ? 'Save Editorial Changes' : 'Save Editorial Item'}
        </button>
      </form>
    </div>
  );
}

const EMPTY_PARTNER_FORM = {
  id: '',
  name: '',
  category: '',
  description: '',
  websiteUrl: '',
  logoUrl: '',
  projectId: '',
  startDate: '',
  endDate: '',
  verifiedDate: '',
  permissionRef: '',
  recognitionAuthorized: false,
};

const PARTNERSHIP_TYPES = [
  'Funding Partner',
  'Implementing Partner',
  'Corporate CSR Partner',
  'Government Body',
  'University or Research Partner',
  'In-Kind Donor',
  'Media Partner',
];

/* ============================================================================
 * 8. GOVERNANCE: LEGAL PROFILE, EXEC COMMITTEE, PAYMENTS, POLICIES & PARTNERS
 * ========================================================================== */
export function GovernanceTab({
  legalDraft,
  setLegalDraft,
  policies,
  partners,
  projects,
  uploads,
  uploadFileToServer,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  legalDraft: LegalProfile;
  setLegalDraft: React.Dispatch<React.SetStateAction<LegalProfile | null>>;
  policies: PolicyItem[];
  partners: PartnerItem[];
  projects: Project[];
  uploads: UploadedFileItem[];
  uploadFileToServer: (file: File, kind: 'image' | 'pdf') => Promise<UploadedFileItem>;
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [policyForm, setPolicyForm] = useState({
    id: '',
    title: '',
    category: 'Governance',
    approvalStatus: 'Pending Internal Board Approval' as PolicyItem['approvalStatus'],
    version: 'v1.0',
    approvalDate: '',
    summary: '',
  });

  const [partnerForm, setPartnerForm] = useState(EMPTY_PARTNER_FORM);

  const policyFormRef = useRef<HTMLFormElement>(null);
  const partnerFormRef = useRef<HTMLFormElement>(null);

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/legal-profile', {
              method: 'PUT',
              body: JSON.stringify(legalDraft),
            });
            setStatusMsg('Institutional legal identity, executive committee, payment settings, and social links updated.');
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Update failed.');
          }
        }}
        className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-5"
      >
        <h2 className="font-serif text-2xl text-[#153B3A]">
          Legal Identity, Executive Committee, Payments &amp; Social Links
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Registered Name</label>
            <input
              value={legalDraft.fullRegisteredName}
              onChange={(e) => setLegalDraft({ ...legalDraft, fullRegisteredName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Registration Authority</label>
            <input
              value={legalDraft.registrationAuthority}
              onChange={(e) => setLegalDraft({ ...legalDraft, registrationAuthority: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Registration Number</label>
            <input
              value={legalDraft.registrationNumber}
              onChange={(e) => setLegalDraft({ ...legalDraft, registrationNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Registration Date</label>
            <input
              value={legalDraft.registrationDate}
              onChange={(e) => setLegalDraft({ ...legalDraft, registrationDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Registered Office</label>
            <input
              value={legalDraft.registeredOffice}
              onChange={(e) => setLegalDraft({ ...legalDraft, registeredOffice: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Verification Email</label>
            <input
              value={legalDraft.verificationEmail}
              onChange={(e) => setLegalDraft({ ...legalDraft, verificationEmail: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">General Telephone</label>
            <input
              value={legalDraft.generalPhone}
              onChange={(e) => setLegalDraft({ ...legalDraft, generalPhone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Audit Status</label>
            <input
              value={legalDraft.auditStatus}
              onChange={(e) => setLegalDraft({ ...legalDraft, auditStatus: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['facebook', 'linkedin', 'instagram', 'youtube', 'whatsapp', 'tiktok', 'x'] as const).map((key) => (
              <div key={key}>
                <label className="block text-xs font-semibold capitalize mb-1">
                  {key === 'whatsapp'
                    ? 'WhatsApp URL or Phone (+8801...)'
                    : key === 'x'
                      ? 'X (Twitter) URL'
                      : `${key} URL`}
                </label>
                <input
                  value={legalDraft.socialLinks[key] || ''}
                  onChange={(e) =>
                    setLegalDraft({
                      ...legalDraft,
                      socialLinks: { ...legalDraft.socialLinks, [key]: e.target.value },
                    })
                  }
                  placeholder={
                    key === 'whatsapp'
                      ? 'https://wa.me/8801XXXXXXXXX or +8801...'
                      : key === 'tiktok'
                        ? 'https://www.tiktok.com/@...'
                        : key === 'x'
                          ? 'https://x.com/...'
                          : `https://${key}.com/...`
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
                />
              </div>
            ))}
          </div>
          <div className="p-3 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#536765]">Live symbol bar preview (Email, WhatsApp &amp; Social links shown in Header &amp; Footer):</span>
            <SocialConnectBar variant="standard" includeEmail overrideLegal={legalDraft} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Homepage Transparency Notice</label>
          <textarea
            rows={2}
            value={legalDraft.homepageNotice}
            onChange={(e) => setLegalDraft({ ...legalDraft, homepageNotice: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>

        {/* Executive Committee Editor */}
        <div className="border border-[#DCE8E2] rounded-md p-4 space-y-3 bg-[#F4F9F6]/60">
          <div className="text-xs font-semibold text-[#153B3A]">Executive Committee Profiles</div>
          {legalDraft.executiveCommittee.map((member, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-3 rounded border border-[#DCE8E2]">
              <input
                placeholder="Role"
                value={member.role}
                onChange={(e) => {
                  const next = [...legalDraft.executiveCommittee];
                  next[idx] = { ...member, role: e.target.value };
                  setLegalDraft({ ...legalDraft, executiveCommittee: next });
                }}
                className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
              />
              <input
                placeholder="Name"
                value={member.name}
                onChange={(e) => {
                  const next = [...legalDraft.executiveCommittee];
                  next[idx] = { ...member, name: e.target.value };
                  setLegalDraft({ ...legalDraft, executiveCommittee: next });
                }}
                className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
              />
              <input
                placeholder="Term"
                value={member.term}
                onChange={(e) => {
                  const next = [...legalDraft.executiveCommittee];
                  next[idx] = { ...member, term: e.target.value };
                  setLegalDraft({ ...legalDraft, executiveCommittee: next });
                }}
                className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
              />
              <input
                placeholder="Optional Photo URL (e.g. /uploads/...)"
                value={member.photoUrl || ''}
                onChange={(e) => {
                  const next = [...legalDraft.executiveCommittee];
                  next[idx] = { ...member, photoUrl: e.target.value };
                  setLegalDraft({ ...legalDraft, executiveCommittee: next });
                }}
                className="sm:col-span-1 px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
              />
              <select
                aria-label={`COI status for ${member.name}`}
                value={member.coiStatus || 'Pending Declaration'}
                onChange={(e) => {
                  const next = [...legalDraft.executiveCommittee];
                  next[idx] = {
                    ...member,
                    coiStatus: e.target.value as 'Cleared' | 'Pending Declaration',
                  };
                  setLegalDraft({ ...legalDraft, executiveCommittee: next });
                }}
                className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded bg-white"
              >
                <option value="Pending Declaration">COI: Pending Declaration</option>
                <option value="Cleared">COI: Cleared</option>
              </select>
              <input
                type="date"
                aria-label={`COI declaration date for ${member.name}`}
                value={member.coiDeclaredDate || ''}
                onChange={(e) => {
                  const next = [...legalDraft.executiveCommittee];
                  next[idx] = { ...member, coiDeclaredDate: e.target.value };
                  setLegalDraft({ ...legalDraft, executiveCommittee: next });
                }}
                className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
              />
              <textarea
                rows={2}
                placeholder="Public Governance Bio"
                value={member.bio}
                onChange={(e) => {
                  const next = [...legalDraft.executiveCommittee];
                  next[idx] = { ...member, bio: e.target.value };
                  setLegalDraft({ ...legalDraft, executiveCommittee: next });
                }}
                className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
              />
            </div>
          ))}
        </div>

        {/* Payment Methods Toggle */}
        <div className="border border-[#DCE8E2] rounded-md p-4 space-y-2 bg-[#F4F9F6]/60">
          <div className="text-xs font-semibold text-[#153B3A]">Payment Channel Activation</div>
          {legalDraft.paymentMethods.map((pm, idx) => (
            <div key={pm.id} className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded border border-[#DCE8E2] text-xs">
              <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={pm.enabled}
                  onChange={(e) => {
                    const next = [...legalDraft.paymentMethods];
                    next[idx] = { ...pm, enabled: e.target.checked };
                    setLegalDraft({ ...legalDraft, paymentMethods: next });
                  }}
                  className="w-4 h-4 accent-[#007F78]"
                />
                <span>{pm.label}</span>
              </label>
              <span className="text-[#536765]">{pm.status}</span>
            </div>
          ))}
        </div>

        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer"
        >
          Save Institutional Record
        </button>
      </form>

      {/* Policy Manager */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <h3 className="font-serif text-xl text-[#153B3A]">Policy Approval &amp; Registry</h3>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md text-xs sm:text-sm">
          {policies.map((pol) => (
            <div key={pol.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#153B3A]">{pol.title}</div>
                <div className="text-xs text-[#536765]">
                  {pol.category} · {pol.approvalStatus} · {pol.version}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label={`Approval status for ${pol.title}`}
                  value={pol.approvalStatus}
                  onChange={async (e) => {
                    try {
                      await adminFetch(`/api/admin/policies/${encodeURIComponent(pol.id)}`, {
                        method: 'PUT',
                        body: JSON.stringify({
                          approvalStatus: e.target.value,
                          version: e.target.value === 'Approved' ? 'v1.0' : pol.version,
                        }),
                      });
                      setStatusMsg(`Updated ${pol.title} status.`);
                    } catch (err) {
                      setErrMsg(err instanceof Error ? err.message : 'Policy update failed.');
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded bg-white"
                >
                  <option value="Pending Internal Board Approval">Pending Internal Board Approval</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Approved">Approved</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setPolicyForm({
                      id: pol.id,
                      title: pol.title,
                      category: pol.category,
                      approvalStatus: pol.approvalStatus,
                      version: pol.version,
                      approvalDate: pol.approvalDate || '',
                      summary: pol.summary,
                    });
                    setTimeout(() => policyFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
                  }}
                  className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/policies/${encodeURIComponent(pol.id)}`, { method: 'DELETE' });
                      setStatusMsg(`Deleted policy ${pol.id}.`);
                    } catch (err) {
                      setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                    }
                  }}
                  className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          ref={policyFormRef}
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminFetch('/api/admin/policies', {
                method: 'POST',
                body: JSON.stringify(policyForm),
              });
              setStatusMsg('Policy saved.');
              setPolicyForm({
                id: '',
                title: '',
                category: 'Governance',
                approvalStatus: 'Pending Internal Board Approval',
                version: 'v1.0',
                approvalDate: '',
                summary: '',
              });
            } catch (err) {
              setErrMsg(err instanceof Error ? err.message : 'Policy save failed.');
            }
          }}
          className={`space-y-3 border-t pt-4 ${policyForm.id ? 'border-[#007F78] bg-[#F4F9F6]/40 p-4 rounded-md border' : 'border-[#DCE8E2]'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#153B3A]">
              {policyForm.id ? 'Edit Policy' : 'Add New Institutional Policy'}
            </div>
            {policyForm.id && (
              <button
                type="button"
                onClick={() =>
                  setPolicyForm({
                    id: '',
                    title: '',
                    category: 'Governance',
                    approvalStatus: 'Pending Internal Board Approval',
                    version: 'v1.0',
                    approvalDate: '',
                    summary: '',
                  })
                }
                className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              required
              placeholder="Policy Title *"
              value={policyForm.title}
              onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              placeholder="Category"
              value={policyForm.category}
              onChange={(e) => setPolicyForm({ ...policyForm, category: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <select
              aria-label="Policy Approval Status"
              value={policyForm.approvalStatus}
              onChange={(e) => setPolicyForm({ ...policyForm, approvalStatus: e.target.value as PolicyItem['approvalStatus'] })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            >
              <option value="Pending Internal Board Approval">Pending Internal Board Approval</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
            </select>
            <input
              placeholder="Version"
              value={policyForm.version}
              onChange={(e) => setPolicyForm({ ...policyForm, version: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
            <input
              type="date"
              aria-label="Approval Date"
              value={policyForm.approvalDate}
              onChange={(e) => setPolicyForm({ ...policyForm, approvalDate: e.target.value })}
              className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Policy Summary"
            value={policyForm.summary}
            onChange={(e) => setPolicyForm({ ...policyForm, summary: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
          >
            {policyForm.id ? 'Update Policy' : 'Save Policy'}
          </button>
        </form>
      </div>

      {/* Partners CRUD */}
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <h3 className="font-serif text-xl text-[#153B3A]">Partners ({partners.length})</h3>
        {partners.length > 0 && (
          <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
            {partners.map((pt) => (
              <div key={pt.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <div>
                  <div className="font-semibold text-[#153B3A]">{pt.name}</div>
                  <div className="text-xs text-[#536765]">
                    {pt.category} · {pt.recognitionAuthorized ? 'Published' : 'Hidden'} {pt.projectId ? `· ${pt.projectId}` : ''} {pt.websiteUrl ? `· ${pt.websiteUrl}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setPartnerForm({ ...pt, projectId: pt.projectId || '', permissionRef: pt.permissionRef || '' });
                      setTimeout(() => partnerFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
                    }}
                    className="text-[#007F78] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/partners/${encodeURIComponent(pt.id)}`, { method: 'DELETE' });
                        setStatusMsg(`Deleted partner ${pt.name}.`);
                      } catch (err) {
                        setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          ref={partnerFormRef}
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminFetch('/api/admin/partners', {
                method: 'POST',
                body: JSON.stringify(partnerForm),
              });
              setStatusMsg(partnerForm.recognitionAuthorized ? 'Partner saved and shown on the public site.' : 'Partner saved. It is hidden from the public site.');
              setPartnerForm(EMPTY_PARTNER_FORM);
            } catch (err) {
              setErrMsg(err instanceof Error ? err.message : 'Partner save failed.');
            }
          }}
          className={`space-y-3 border-t pt-4 ${partnerForm.id ? 'border-[#007F78] bg-[#F4F9F6]/40 p-4 rounded-md border' : 'border-[#DCE8E2]'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#153B3A]">
              {partnerForm.id ? 'Edit Partner' : 'Add Partner'}
            </div>
            {partnerForm.id && (
              <button
                type="button"
                onClick={() => setPartnerForm(EMPTY_PARTNER_FORM)}
                className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="partner-name" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Partner Name *
              </label>
              <input
                id="partner-name"
                required
                value={partnerForm.name}
                onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
            <div>
              <label htmlFor="partner-category" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Partnership Type *
              </label>
              <input
                id="partner-category"
                required
                list="partnership-types"
                value={partnerForm.category}
                onChange={(e) => setPartnerForm({ ...partnerForm, category: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
            <div>
              <label htmlFor="partner-websiteUrl" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Official Website
              </label>
              <input
                id="partner-websiteUrl"
                type="url"
                placeholder="https://..."
                value={partnerForm.websiteUrl}
                onChange={(e) => setPartnerForm({ ...partnerForm, websiteUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
            <div>
              <label htmlFor="partner-projectId" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Supported Project
              </label>
              <select
                id="partner-projectId"
                value={partnerForm.projectId}
                onChange={(e) => setPartnerForm({ ...partnerForm, projectId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              >
                <option value="">Whole foundation</option>
                {projects.map((p) => (
                  <option key={p.projectId} value={p.projectId}>
                    {p.projectId}: {p.titleEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="partner-startDate" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Start Date
              </label>
              <input
                id="partner-startDate"
                type="date"
                value={partnerForm.startDate}
                onChange={(e) => setPartnerForm({ ...partnerForm, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
            <div>
              <label htmlFor="partner-endDate" className="block text-xs font-semibold text-[#153B3A] mb-1">
                End Date (empty if ongoing)
              </label>
              <input
                id="partner-endDate"
                type="date"
                value={partnerForm.endDate}
                onChange={(e) => setPartnerForm({ ...partnerForm, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
          </div>
          <datalist id="partnership-types">
            {PARTNERSHIP_TYPES.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <MediaPickerField
            id="partner-logo"
            label="Logo"
            kind="image"
            value={partnerForm.logoUrl}
            uploads={uploads}
            onChange={(logoUrl) => setPartnerForm((f) => ({ ...f, logoUrl }))}
            onUploadFile={uploadFileToServer}
          />
            <div>
              <label htmlFor="partner-description" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Short Description
              </label>
              <input
                id="partner-description"
                maxLength={400}
                value={partnerForm.description}
                onChange={(e) => setPartnerForm({ ...partnerForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="partner-permissionRef" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Written Permission: Where Is It Filed?
              </label>
              <input
                id="partner-permissionRef"
                required={partnerForm.recognitionAuthorized}
                placeholder="Letter of 12 Dec 2026, folder P-04"
                aria-describedby="partner-permission-help"
                value={partnerForm.permissionRef}
                onChange={(e) => setPartnerForm({ ...partnerForm, permissionRef: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
            <div>
              <label htmlFor="partner-verifiedDate" className="block text-xs font-semibold text-[#153B3A] mb-1">
                Date Partnership Was Checked
              </label>
              <input
                id="partner-verifiedDate"
                type="date"
                value={partnerForm.verifiedDate}
                onChange={(e) => setPartnerForm({ ...partnerForm, verifiedDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
              />
            </div>
          </div>
          <p id="partner-permission-help" className="text-xs text-[#536765]">
            Permission details stay in this panel. Do not upload the letter to the Media Library: files there have public links.
          </p>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#153B3A] cursor-pointer">
            <input
              type="checkbox"
              checked={partnerForm.recognitionAuthorized}
              onChange={(e) => setPartnerForm({ ...partnerForm, recognitionAuthorized: e.target.checked })}
              className="w-4 h-4 accent-[#007F78]"
            />
            <span>Show on the public site (needs the partner's written permission)</span>
          </label>
          <div>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
            >
              {partnerForm.id ? 'Update Partner' : 'Save Partner'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. FUNDING TRACKER TAB
 * ========================================================================== */
const EMPTY_FUNDING_FORM = {
  id: '',
  title: '',
  donorType: 'Institutional Grant' as FundingOpportunity['donorType'],
  organization: '',
  deadline: '2027-06-30',
  stage: 'Identified' as FundingOpportunity['stage'],
  focalOfficer: '',
  notes: '',
};

export function FundingTab({
  funding,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  funding: FundingOpportunity[];
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [form, setForm] = useState(EMPTY_FUNDING_FORM);
  const formRef = useRef<HTMLFormElement>(null);

  const focusForm = () => {
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#153B3A]">Institutional Funding Tracker ({funding.length})</h2>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_FUNDING_FORM);
              focusForm();
            }}
            className="text-xs font-semibold text-[#007F78] hover:underline cursor-pointer"
          >
            + New Opportunity
          </button>
        </div>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md">
          {funding.map((f) => (
            <div key={f.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#153B3A]">
                  {f.title} <span className="text-xs font-normal text-[#007F78]">({f.stage})</span>
                </div>
                <div className="text-xs text-[#536765]">
                  {f.donorType} · {f.organization} · Deadline: {f.deadline}
                </div>
                <p className="text-xs text-[#536765]">{f.notes}</p>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: f.id,
                      title: f.title,
                      donorType: f.donorType,
                      organization: f.organization,
                      deadline: f.deadline,
                      stage: f.stage,
                      focalOfficer: f.focalOfficer,
                      notes: f.notes,
                    });
                    focusForm();
                  }}
                  className="text-[#007F78] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch(`/api/admin/funding/${encodeURIComponent(f.id)}`, { method: 'DELETE' });
                      setStatusMsg(`Deleted funding opportunity ${f.id}.`);
                    } catch (e) {
                      setErrMsg(e instanceof Error ? e.message : 'Delete failed.');
                    }
                  }}
                  className="text-red-700 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form
        ref={formRef}
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/funding', {
              method: 'POST',
              body: JSON.stringify(form),
            });
            setStatusMsg('Saved funding opportunity to tracker.');
            setForm(EMPTY_FUNDING_FORM);
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Save failed.');
          }
        }}
        className={`bg-white rounded-lg p-6 space-y-4 ${form.id ? 'border-2 border-[#007F78]' : 'border border-[#DCE8E2]'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-[#153B3A]">
            {form.id ? 'Edit Funding Opportunity' : 'Add Funding Opportunity'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_FUNDING_FORM)}
              className="text-xs font-semibold text-[#536765] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Opportunity Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Donor / Agency Name"
            value={form.organization}
            onChange={(e) => setForm({ ...form, organization: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Donor Type"
            value={form.donorType}
            onChange={(e) => setForm({ ...form, donorType: e.target.value as FundingOpportunity['donorType'] })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {['Government', 'Institutional Grant', 'International NGO', 'Corporate CSR', 'Research Collaboration'].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            aria-label="Pipeline Stage"
            value={form.stage}
            onChange={(e) => setForm({ ...form, stage: e.target.value as FundingOpportunity['stage'] })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {['Identified', 'Eligibility Check', 'Proposal Drafting', 'Submitted', 'Awarded', 'Closed'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            placeholder="Focal Officer"
            value={form.focalOfficer}
            onChange={(e) => setForm({ ...form, focalOfficer: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
        >
          Save to Tracker
        </button>
      </form>
    </div>
  );
}

/* ============================================================================
 * 10. MEDIA & PDF LIBRARY TAB (UPLOAD & DELETE FILES)
 * ========================================================================== */
const EMPTY_VIDEO = {
  id: '',
  titleEn: '',
  titleBn: '',
  category: 'Field Activity',
  videoUrl: '',
  location: 'Bangladesh',
  recordedDate: '',
  descriptionEn: '',
  descriptionBn: '',
  status: 'Published' as WorkflowStatus,
  consentRecorded: false,
};

export function MediaLibraryTab({
  uploads,
  videos,
  onUploadFile,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: SharedContentProps & { videos?: GalleryVideoItem[] }) {
  const imgInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const [videoForm, setVideoForm] = useState(EMPTY_VIDEO);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'pdf') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const saved = await onUploadFile(file, kind);
      setStatusMsg(`Uploaded ${saved.originalName} (${saved.url}).`);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-[#153B3A]">Photo &amp; PDF Upload Library</h2>
            <p className="text-xs text-[#536765] mt-1">
              Upload photos (PNG, JPG, JPEG, JFIF, WEBP, GIF, BMP) and official PDFs (up to 10 MB each) to use across Hero Slides, Projects, News, Startup Popup, and Documents.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={imgInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.jfif,.webp,.gif,.bmp,image/png,image/jpeg,image/webp,image/gif,image/bmp"
              onChange={(e) => handleUpload(e, 'image')}
              className="hidden"
            />
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => handleUpload(e, 'pdf')}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => imgInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{busy ? 'Uploading...' : 'Upload Photo'}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => pdfInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#153B3A] bg-[#F4F9F6] hover:bg-[#E7F2EC] border border-[#DCE8E2] rounded-md cursor-pointer disabled:opacity-60"
            >
              <FileText className="w-3.5 h-3.5 text-[#007F78]" aria-hidden="true" />
              <span>Upload PDF</span>
            </button>
          </div>
        </div>

        {uploads.length === 0 ? (
          <p className="text-sm text-[#536765]">No photos or PDFs uploaded yet. Use the buttons above to upload files.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {uploads.map((item) => (
              <div key={item.id} className="border border-[#DCE8E2] rounded-md p-3.5 space-y-2.5">
                <div className="flex items-center gap-3">
                  {item.fileType === 'image' ? (
                    <img
                      src={item.url}
                      alt={item.originalName}
                      className="w-16 h-16 object-cover rounded border border-[#DCE8E2] bg-[#F4F9F6] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded border border-[#DCE8E2] bg-[#F4F9F6] flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6 text-[#007F78]" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-semibold text-[#153B3A] truncate">{item.originalName}</div>
                    <div className="text-xs text-[#536765]">
                      {item.fileType.toUpperCase()} · {Math.max(1, Math.round(item.sizeBytes / 1024))} KB
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#007F78] hover:underline font-mono truncate"
                      >
                        {item.url}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (renamingId === item.id) {
                          setRenamingId(null);
                        } else {
                          setRenamingId(item.id);
                          setRenameDraft(item.originalName);
                        }
                      }}
                      className="px-2 py-1 text-xs font-semibold text-[#007F78] hover:bg-[#F4F9F6] rounded cursor-pointer"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.originalName}`}
                      onClick={async () => {
                        try {
                          await adminFetch(`/api/admin/uploads/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
                          setStatusMsg(`Deleted file ${item.originalName}.`);
                        } catch (err) {
                          setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                        }
                      }}
                      className="p-2 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {renamingId === item.id && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DCE8E2]">
                    <input
                      aria-label={`New label for ${item.originalName}`}
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      placeholder="File label"
                      className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs border border-[#DCE8E2] rounded"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminFetch(`/api/admin/uploads/${encodeURIComponent(item.id)}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ originalName: renameDraft }),
                          });
                          setStatusMsg(`Renamed file to "${renameDraft}".`);
                          setRenamingId(null);
                        } catch (err) {
                          setErrMsg(err instanceof Error ? err.message : 'Rename failed.');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#007F78] rounded cursor-pointer"
                    >
                      Save Name
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingId(null)}
                      className="text-xs text-[#536765] hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Video Gallery CRUD Manager */}
      {videos && (
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Video className="w-5 h-5 text-[#007F78]" aria-hidden="true" />
          <div>
            <h3 className="font-serif text-xl text-[#153B3A]">Video Gallery Manager ({videos.length})</h3>
            <p className="text-xs text-[#536765]">
              Publish verified YouTube, Vimeo, or direct MP4 field documentation clips onto the public /gallery page.
            </p>
          </div>
        </div>

        {videos.length > 0 && (
          <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md text-xs sm:text-sm">
            {videos.map((v) => (
              <div key={v.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#153B3A]">{v.titleEn}</div>
                  <div className="text-xs text-[#536765]">
                    {[v.category, v.location, v.recordedDate, v.status].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() =>
                      setVideoForm({
                        id: v.id,
                        titleEn: v.titleEn,
                        titleBn: v.titleBn,
                        category: v.category,
                        videoUrl: v.videoUrl,
                        location: v.location,
                        recordedDate: v.recordedDate,
                        descriptionEn: v.descriptionEn,
                        descriptionBn: v.descriptionBn,
                        status: v.status,
                        consentRecorded: false,
                      })
                    }
                    className="text-[#007F78] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/videos/${encodeURIComponent(v.id)}`, { method: 'DELETE' });
                        setStatusMsg(`Deleted video "${v.titleEn}".`);
                      } catch (err) {
                        setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                      }
                    }}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminFetch('/api/admin/videos', {
                method: 'POST',
                body: JSON.stringify(videoForm),
              });
              setStatusMsg(videoForm.status === 'Draft' ? 'Video saved as a draft.' : 'Video published on the gallery page.');
              setVideoForm(EMPTY_VIDEO);
            } catch (err) {
              setErrMsg(err instanceof Error ? err.message : 'Could not save video.');
            }
          }}
          className="border border-[#DCE8E2] rounded-md p-4 bg-[#F4F9F6]/60 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#153B3A]">
              {videoForm.id ? 'Edit Video Entry' : 'Add YouTube / Vimeo / MP4 Video'}
            </span>
            {videoForm.id && (
              <button
                type="button"
                onClick={() =>
                  setVideoForm(EMPTY_VIDEO)
                }
                className="text-xs text-[#536765] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              required
              placeholder="Video Title (English) *"
              value={videoForm.titleEn}
              onChange={(e) => setVideoForm({ ...videoForm, titleEn: e.target.value })}
              className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
            />
            <input
              placeholder="Video Title (Bangla)"
              value={videoForm.titleBn}
              onChange={(e) => setVideoForm({ ...videoForm, titleBn: e.target.value })}
              className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
            />
            <input
              required
              placeholder="YouTube, Vimeo, or MP4 URL *"
              value={videoForm.videoUrl}
              onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
              className="px-3 py-2 bg-white border border-[#DCE8E2] rounded sm:col-span-2"
            />
            <input
              placeholder="Category (e.g. Field Activity)"
              value={videoForm.category}
              onChange={(e) => setVideoForm({ ...videoForm, category: e.target.value })}
              className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
            />
            <input
              placeholder="Location (e.g. Satkhira, Bangladesh)"
              value={videoForm.location}
              onChange={(e) => setVideoForm({ ...videoForm, location: e.target.value })}
              className="px-3 py-2 bg-white border border-[#DCE8E2] rounded"
            />
            <label className="space-y-1">
              <span className="block text-[#536765]">Recording date (optional)</span>
              <input
                type="date"
                value={videoForm.recordedDate}
                onChange={(e) => setVideoForm({ ...videoForm, recordedDate: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#DCE8E2] rounded"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[#536765]">Status</span>
              <select
                value={videoForm.status}
                onChange={(e) => setVideoForm({ ...videoForm, status: e.target.value as WorkflowStatus })}
                className="w-full px-3 py-2 bg-white border border-[#DCE8E2] rounded"
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft (not public)</option>
              </select>
            </label>
          </div>
          <textarea
            rows={2}
            placeholder="Brief description (English)"
            value={videoForm.descriptionEn}
            onChange={(e) => setVideoForm({ ...videoForm, descriptionEn: e.target.value })}
            className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E2] rounded"
          />
          <textarea
            rows={2}
            placeholder="Brief description (Bangla)"
            value={videoForm.descriptionBn}
            onChange={(e) => setVideoForm({ ...videoForm, descriptionBn: e.target.value })}
            className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E2] rounded"
          />
          {videoForm.status === 'Published' && (
            <label className="flex items-start gap-2 text-xs text-[#153B3A]">
              <input
                type="checkbox"
                required
                checked={videoForm.consentRecorded}
                onChange={(e) => setVideoForm({ ...videoForm, consentRecorded: e.target.checked })}
                className="mt-0.5 w-4 h-4 shrink-0"
              />
              <span>Everyone recognisable in this video gave recorded consent to publish it, and for children a parent or guardian did. *</span>
            </label>
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded cursor-pointer"
          >
            Save Video to Gallery
          </button>
        </form>
      </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 11. TEAM & RBAC USERS TAB (CREATE / ROLE EDIT / RESET PASSWORD / DELETE)
 * ========================================================================== */
export function UsersTab({
  users,
  currentUserId,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  users: AdminUser[];
  currentUserId: string;
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [newUserForm, setNewUserForm] = useState({
    email: '',
    fullName: '',
    role: 'Program Manager' as AdminRole,
    password: '',
  });
  const [showNewPw, setShowNewPw] = useState(false);
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
        <h2 className="font-serif text-2xl text-[#153B3A]">Role-Based Access Control (RBAC)</h2>
        <div className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md text-xs sm:text-sm">
          {users.map((u) => (
            <div key={u.id} className="p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#153B3A]">{u.fullName}</div>
                  <div className="text-xs text-[#536765]">
                    {u.email} · <span className="text-[#007F78] font-medium">{u.role}</span>
                    {!u.totpEnabled && ' · 2FA not set up yet'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  {u.id !== currentUserId && (
                    <select
                      aria-label={`Role for ${u.email}`}
                      value={u.role}
                      onChange={async (e) => {
                        try {
                          await adminFetch(`/api/admin/users/${encodeURIComponent(u.id)}/role`, {
                            method: 'PATCH',
                            body: JSON.stringify({ role: e.target.value }),
                          });
                          setStatusMsg(`Updated role for ${u.email} to ${e.target.value}.`);
                        } catch (err) {
                          setErrMsg(err instanceof Error ? err.message : 'Role update failed.');
                        }
                      }}
                      className="px-2.5 py-1 text-xs border border-[#DCE8E2] rounded bg-white text-[#153B3A]"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setResetTargetId(resetTargetId === u.id ? null : u.id);
                      setResetPassword('');
                    }}
                    className="text-[#007F78] hover:underline cursor-pointer"
                  >
                    Reset Password
                  </button>
                  {u.id !== currentUserId && u.totpEnabled && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminFetch(`/api/admin/users/${encodeURIComponent(u.id)}/reset-2fa`, { method: 'POST' });
                          setStatusMsg(`${u.email} was signed out and must set up two-factor again at the next sign-in.`);
                        } catch (err) {
                          setErrMsg(err instanceof Error ? err.message : 'Two-factor reset failed.');
                        }
                      }}
                      className="text-[#007F78] hover:underline cursor-pointer"
                    >
                      Reset 2FA
                    </button>
                  )}
                  {u.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminFetch(`/api/admin/users/${encodeURIComponent(u.id)}`, { method: 'DELETE' });
                          setStatusMsg(`Removed staff account ${u.email}.`);
                        } catch (err) {
                          setErrMsg(err instanceof Error ? err.message : 'Delete failed.');
                        }
                      }}
                      className="text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {resetTargetId === u.id && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DCE8E2]">
                  <input
                    type="password"
                    placeholder="New password (12+ chars, letters + number)"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    className="flex-1 min-w-[220px] px-3 py-1.5 text-xs border border-[#DCE8E2] rounded"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminFetch(`/api/admin/users/${encodeURIComponent(u.id)}/password`, {
                          method: 'PATCH',
                          body: JSON.stringify({ password: resetPassword }),
                        });
                        setStatusMsg(`Password reset for ${u.email}.`);
                        setResetTargetId(null);
                        setResetPassword('');
                      } catch (err) {
                        setErrMsg(err instanceof Error ? err.message : 'Password reset failed.');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#007F78] rounded cursor-pointer"
                  >
                    Save New Password
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adminFetch('/api/admin/users', {
              method: 'POST',
              body: JSON.stringify(newUserForm),
            });
            setStatusMsg(`Created ${newUserForm.role} account for ${newUserForm.email}.`);
            setNewUserForm({ email: '', fullName: '', role: 'Program Manager', password: '' });
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : 'Could not create user.');
          }
        }}
        className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4"
      >
        <h3 className="font-serif text-xl text-[#153B3A]">Add Staff / Role Account</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Full Name"
            value={newUserForm.fullName}
            onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <input
            required
            type="email"
            placeholder="Institutional Email"
            value={newUserForm.email}
            onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
          />
          <select
            aria-label="Role"
            value={newUserForm.role}
            onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as AdminRole })}
            className="px-3 py-2 text-sm border border-[#DCE8E2] rounded-md bg-white"
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <div className="relative">
            <input
              required
              type={showNewPw ? 'text' : 'password'}
              placeholder="Password (12+ chars, letter + number)"
              value={newUserForm.password}
              onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
              className="w-full px-3 py-2 pr-9 text-sm border border-[#DCE8E2] rounded-md"
            />
            <button
              type="button"
              aria-label={showNewPw ? 'Hide password' : 'Show password'}
              onClick={() => setShowNewPw(!showNewPw)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#536765] cursor-pointer"
            >
              {showNewPw ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-[#007F78] rounded-md cursor-pointer"
        >
          Create Role Account
        </button>
      </form>
    </div>
  );
}
