import React, { useState } from 'react';
import { Download } from 'lucide-react';
import type { BackupStatus } from '../../shared/types';
import type { AdminFetchFn } from './AdminProgramsTabs';

const DAY_MS = 24 * 60 * 60 * 1000;

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function BackupPanel({
  status,
  authToken,
  adminFetch,
  setStatusMsg,
  setErrMsg,
}: {
  status: BackupStatus;
  authToken: string;
  adminFetch: AdminFetchFn;
  setStatusMsg: (msg: string | null) => void;
  setErrMsg: (msg: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const latest = status.backups[0];
  const problem = !status.keyConfigured
    ? 'No backups are being made. Set FIELD_ENCRYPTION_KEY on the server and restart it.'
    : status.lastError
      ? `The last backup failed: ${status.lastError}`
      : !status.cloud && latest && Date.now() - Date.parse(latest.createdAt) > 2 * DAY_MS
        ? 'The newest backup is more than two days old. Check that the server keeps running.'
        : null;

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    try {
      setStatusMsg(await action());
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Backup action failed.');
    } finally {
      setBusy(false);
    }
  };

  const download = async (file: string) => {
    setStatusMsg(null);
    setErrMsg(null);
    const res = await fetch(`/api/admin/backups/${encodeURIComponent(file)}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) throw new Error('The backup could not be downloaded. Sign in again and retry.');
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = file;
    a.click();
    URL.revokeObjectURL(url);
    return `Downloaded ${file}. Store it away from this server, and keep the encryption key somewhere else.`;
  };

  return (
    <div className="bg-white border border-[#DCE8E2] rounded-lg p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-xl text-[#153B3A]">Encrypted Backups</h3>
        <button
          type="button"
          disabled={busy || !status.keyConfigured}
          onClick={() =>
            run(async () => {
              await adminFetch('/api/admin/backups', { method: 'POST' });
              return 'Backup created and checked: it can be restored.';
            })
          }
          className="px-4 py-2 text-xs font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60"
        >
          {busy ? 'Working...' : 'Back Up Now'}
        </button>
      </div>
      <p className="text-sm text-[#536765] leading-relaxed">
        {status.cloud
          ? 'Every change is saved to your Cloud Storage bucket. Once a week, also make a backup here, download it and store it outside Google Cloud.'
          : 'The database and uploaded files are backed up every day. One copy per day is kept for seven days.'}
        {!status.cloud &&
          !status.separateFolder &&
          ' These copies sit on the same disk as the site, so download one every week and store it elsewhere.'}
      </p>
      {problem && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
          {problem}
        </div>
      )}
      {status.backups.length > 0 && (
        <ul className="divide-y divide-[#DCE8E2] border border-[#DCE8E2] rounded-md text-xs sm:text-sm">
          {status.backups.map((b) => (
            <li key={b.file} className="p-3 flex flex-wrap items-center justify-between gap-2 text-[#153B3A] tabular-nums">
              <span>
                {new Date(b.createdAt).toLocaleString()} · {formatSize(b.sizeBytes)}
              </span>
              <button
                type="button"
                disabled={busy}
                aria-label={`Download backup from ${new Date(b.createdAt).toLocaleString()}`}
                onClick={() => run(() => download(b.file))}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#007F78] hover:underline cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
