import React, { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Upload } from 'lucide-react';
import type { UploadedFileItem } from '../../shared/types';
import { isSafeUrl } from '../../shared/auraLogic';

interface MediaPickerFieldProps {
  id: string;
  label: string;
  kind: 'image' | 'pdf';
  value: string;
  uploads: UploadedFileItem[];
  onChange: (nextUrl: string, uploadedFile?: UploadedFileItem) => void;
  onUploadFile: (file: File, kind: 'image' | 'pdf') => Promise<UploadedFileItem>;
  placeholder?: string;
}

export function MediaPickerField({
  id,
  label,
  kind,
  value,
  uploads,
  onChange,
  onUploadFile,
  placeholder,
}: MediaPickerFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const matchingUploads = uploads.filter((u) => u.fileType === kind);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const uploaded = await onUploadFile(file, kind);
      onChange(uploaded.url, uploaded);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-semibold text-[#153B3A]">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={kind === 'pdf' ? '.pdf,application/pdf' : '.png,.jpg,.jpeg,.jfif,.webp,.gif,.bmp,image/png,image/jpeg,image/webp,image/gif,image/bmp'}
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#007F78] bg-[#F4F9F6] hover:bg-[#E7F2EC] border border-[#DCE8E2] rounded cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busy ? 'Uploading...' : kind === 'pdf' ? 'Upload PDF' : 'Upload Photo'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || (kind === 'pdf' ? '/uploads/doc-....pdf' : '/uploads/img-....jpg')}
          className="flex-1 px-3 py-2 text-sm border border-[#DCE8E2] rounded-md"
        />
        {matchingUploads.length > 0 && (
          <select
            aria-label={`Choose uploaded ${kind}`}
            value={matchingUploads.some((u) => u.url === value) ? value : ''}
            onChange={(e) => {
              const selected = matchingUploads.find((u) => u.url === e.target.value);
              if (selected) onChange(selected.url, selected);
            }}
            className="sm:w-56 px-2.5 py-2 text-xs border border-[#DCE8E2] rounded-md bg-white text-[#153B3A]"
          >
            <option value="">
              {kind === 'pdf' ? 'Select uploaded PDF...' : 'Select uploaded photo...'}
            </option>
            {matchingUploads.map((u) => (
              <option key={u.id} value={u.url}>
                {u.originalName}
              </option>
            ))}
          </select>
        )}
      </div>

      {value && isSafeUrl(value) && (
        <div className="flex items-center gap-2 text-xs text-[#536765]">
          {kind === 'image' ? (
            <>
              <ImageIcon className="w-3.5 h-3.5 text-[#007F78] shrink-0" aria-hidden="true" />
              <img
                src={value}
                alt="Preview"
                className="h-10 w-16 object-cover rounded border border-[#DCE8E2] bg-[#F4F9F6]"
              />
              <span className="truncate font-mono">{value}</span>
            </>
          ) : (
            <>
              <FileText className="w-3.5 h-3.5 text-[#007F78] shrink-0" aria-hidden="true" />
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#007F78] hover:underline font-mono truncate"
              >
                {value}
              </a>
            </>
          )}
        </div>
      )}

      {err && (
        <p role="alert" className="text-xs text-red-700">
          {err}
        </p>
      )}
    </div>
  );
}
