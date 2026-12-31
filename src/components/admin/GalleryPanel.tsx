import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { GalleryPhoto, UploadedFileItem } from '../../shared/types';
import { MediaPickerField } from './MediaPickerField';

const EMPTY = { imageUrl: '', captionEn: '', captionBn: '', photoPlace: '', photoDate: '', consentRecorded: false };
const INPUT = 'w-full px-3 py-2 text-sm border border-[#DCE8E2] rounded-md';

/** Redraw the photo at web size. This also drops hidden camera data such as the GPS position. */
async function shrinkPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('This photo could not be read.');
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

export function GalleryPanel({
  photos,
  uploads,
  onUploadFile,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  photos: GalleryPhoto[];
  uploads: UploadedFileItem[];
  onUploadFile: (file: File, kind: 'image' | 'pdf') => Promise<UploadedFileItem>;
  adminFetch: (url: string, options?: RequestInit) => Promise<unknown>;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [form, setForm] = useState(EMPTY);

  const run = async (url: string, options: RequestInit, done: string) => {
    try {
      await adminFetch(url, options);
      setStatusMsg(done);
      return true;
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Action failed.');
      return false;
    }
  };

  const text = (key: 'captionEn' | 'captionBn' | 'photoPlace' | 'photoDate', label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`gallery-${key}`} className="block text-xs font-semibold text-[#153B3A] mb-1">
        {label}
      </label>
      <input id={`gallery-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={INPUT} {...props} />
    </div>
  );

  return (
    <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-[#153B3A]">Public Photo Gallery ({photos.length})</h2>
        <p className="text-xs text-[#536765] mt-1">
          Shown on the Photo Gallery page; the six newest also appear in the footer. Photos uploaded here are resized and their hidden location data is removed.
        </p>
      </div>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run('/api/admin/gallery', { method: 'POST', body: JSON.stringify(form) }, 'Photo added to the public gallery.')) setForm(EMPTY);
        }}
      >
        <MediaPickerField
          id="gallery-photo"
          label="Photo *"
          kind="image"
          value={form.imageUrl}
          uploads={uploads}
          onChange={(imageUrl) => setForm((f) => ({ ...f, imageUrl }))}
          onUploadFile={async (file, kind) => onUploadFile(await shrinkPhoto(file), kind)}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {text('captionEn', 'Caption (English) *', { required: true, maxLength: 200 })}
          {text('captionBn', 'Caption (Bengali)', { maxLength: 200 })}
          {text('photoPlace', 'Place', { maxLength: 120 })}
          {text('photoDate', 'Date', { type: 'date' })}
        </div>
        <label className="flex items-start gap-2 text-sm text-[#153B3A] cursor-pointer">
          <input
            type="checkbox"
            required
            checked={form.consentRecorded}
            onChange={(e) => setForm({ ...form, consentRecorded: e.target.checked })}
            className="mt-0.5 w-4 h-4 shrink-0"
          />
          <span>Everyone recognisable in this photo gave recorded consent to publish it, and for children a parent or guardian did. *</span>
        </label>
        <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer">
          Add to Gallery
        </button>
      </form>
      {photos.length > 0 && (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {photos.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-3 border border-[#DCE8E2] rounded-md">
              <img src={p.imageUrl} alt="" loading="lazy" className="w-16 h-12 object-cover rounded shrink-0" />
              <span className="min-w-0 flex-1 text-xs text-[#153B3A] break-words">{p.captionEn}</span>
              <button
                type="button"
                aria-label={`Remove ${p.captionEn}`}
                onClick={() =>
                  run(
                    `/api/admin/gallery/${encodeURIComponent(p.id)}`,
                    { method: 'DELETE' },
                    'Removed from the gallery. The file is still in the library above: delete it there too if consent was withdrawn.',
                  )
                }
                className="p-2 text-red-700 hover:bg-red-50 rounded cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
