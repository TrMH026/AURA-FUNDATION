import path from 'node:path';
import type { BackupFile, BackupStatus } from '../src/shared/types.ts';
import { createBackup, getBackupKey, listBackups } from './backup.ts';
import { cloudEnabled, restartIfOutdated, saveIfChanged } from './cloud-storage.ts';
import { DATA_DIR, db, listUploadedFiles, writeAuditLog } from './db.ts';
import { readUploadFile } from './uploads.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
export const BACKUP_DIR = path.resolve(process.env.BACKUP_DIR || path.join(DATA_DIR, 'backups'));

let running: Promise<BackupFile> | null = null;
let lastError: string | null = null;

export function getBackupStatus(): BackupStatus {
  return {
    keyConfigured: Boolean(getBackupKey()),
    cloud: cloudEnabled,
    separateFolder: Boolean(process.env.BACKUP_DIR),
    lastError,
    backups: listBackups(BACKUP_DIR),
  };
}

export function runBackup(): Promise<BackupFile> {
  const uploads = {
    files: listUploadedFiles().map((f) => ({ name: f.fileName, sizeBytes: f.sizeBytes })),
    read: readUploadFile,
  };
  running ??= createBackup(db, uploads, DATA_DIR, BACKUP_DIR, cloudEnabled)
    .then((backup) => {
      lastError = null;
      return backup;
    })
    .catch((err: unknown) => {
      lastError = err instanceof Error ? err.message : 'Backup failed.';
      throw err;
    })
    .finally(() => {
      running = null;
    });
  return running;
}

/**
 * Apply the retention periods promised on /privacy. Amounts and approved hours stay, without the person,
 * so public totals do not change. Safeguarding reports are kept, as that page says.
 */
export function purgeExpiredData(now = new Date()): number {
  const yearsAgo = (years: number) => {
    const d = new Date(now);
    d.setUTCFullYear(d.getUTCFullYear() - years);
    return d.toISOString();
  };
  return db.transaction(() => {
    const changes = [
      db.prepare(`
        UPDATE donations SET donor_name = 'Expired record', donor_email = '', donor_phone = NULL, is_anonymous = 1,
          public_acknowledgment = 0, honouree_name = '', honouree_email = '', honouree_message = ''
        WHERE donor_email != '' AND COALESCE(recurring_cancelled_at, created_at) < ?
          AND (donation_type != 'recurring' OR recurring_cancelled_at IS NOT NULL)
      `).run(yearsAgo(7)).changes,
      db.prepare(`
        UPDATE volunteer_hours SET volunteer_name = 'Volunteer', volunteer_email = '', notes = ''
        WHERE status = 'Approved' AND volunteer_email != '' AND created_at < ?
      `).run(yearsAgo(3)).changes,
      db.prepare("DELETE FROM volunteer_hours WHERE status != 'Approved' AND created_at < ?").run(yearsAgo(3)).changes,
      db.prepare(`
        DELETE FROM submissions
        WHERE form_type IN ('volunteer', 'professional-volunteer', 'internship') AND created_at < ?
      `).run(yearsAgo(3)).changes,
      db.prepare("DELETE FROM newsletter_subscribers WHERE status = 'Unsubscribed'").run().changes,
    ];
    const total = changes.reduce((a, b) => a + b, 0);
    if (total > 0) {
      const [gifts, hours, unapproved, forms, subscribers] = changes;
      writeAuditLog('system', 'System', 'PURGE_EXPIRED_DATA', 'retention', now.toISOString().slice(0, 10),
        `Retention periods applied: ${gifts} donor and ${hours} volunteer records anonymised; ${unapproved} unapproved hours, ${forms} volunteer forms and ${subscribers} unsubscribed emails deleted.`);
    }
    return total;
  })();
}

let warnedMissingBackupKey = false;

async function runDueMaintenance(): Promise<void> {
  const latest = listBackups(BACKUP_DIR)[0];
  // With a bucket, its own object versions are the daily history, and local files would not survive anyway.
  if (!cloudEnabled && (!latest || Date.now() - Date.parse(latest.createdAt) >= DAY_MS)) {
    if (!getBackupKey()) {
      if (!warnedMissingBackupKey) {
        warnedMissingBackupKey = true;
        console.warn('Automatic backups skipped: set FIELD_ENCRYPTION_KEY (16+ characters) on the server to enable encrypted backups.');
      }
    } else {
      warnedMissingBackupKey = false;
      // Back up first, so a purge can still be undone for a few days.
      await runBackup().catch((err) => console.error('Backup failed:', err));
    }
  }
  purgeExpiredData();
  await saveIfChanged();
}

/** Check once at start and then hourly, so a restart or a failed attempt never skips a day. */
export function startMaintenance(): void {
  const tick = () => void runDueMaintenance().catch((err) => console.error('Maintenance failed:', err));
  tick();
  setInterval(tick, 60 * 60 * 1000).unref();
  if (cloudEnabled) {
    setInterval(() => void restartIfOutdated().catch((err) => console.error('Version check failed:', err)), 60_000).unref();
  }
}
