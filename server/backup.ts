import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import Database from 'better-sqlite3';
import type { BackupFile } from '../src/shared/types.ts';

// This file must not import db.ts: restoring has to work while data/aura.db is missing or damaged.

const MAGIC = Buffer.from('AURABK1\n');
const HEADER_BYTES = MAGIC.length + 12;
const TAG_BYTES = 16;
const FILE_PATTERN = /^aura-[\dTZ-]+\.aurabk$/;
export const KEEP_DAYS = 7;

/** Null when FIELD_ENCRYPTION_KEY is not set: a key stored in the database would be locked inside the backup. */
export function getBackupKey(): Buffer | null {
  const envKey = (process.env.FIELD_ENCRYPTION_KEY || '').trim();
  if (envKey.length < 16) return null;
  return Buffer.from(crypto.hkdfSync('sha256', envKey, '', 'aura-backup-v1', 32));
}

export interface UploadSource {
  files: Array<{ name: string; sizeBytes: number }>;
  read: (name: string) => Promise<Buffer | null>;
}

function requireKey(): Buffer {
  const key = getBackupKey();
  if (!key) throw new Error('Set FIELD_ENCRYPTION_KEY (16+ characters) on the server first.');
  return key;
}

function frame(name: string, size: number): Buffer {
  const head = Buffer.from(JSON.stringify({ name, size }));
  const length = Buffer.alloc(4);
  length.writeUInt32BE(head.length);
  return Buffer.concat([length, head]);
}

async function* encryptedArchive(dbBytes: Buffer, uploads: UploadSource, key: Buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  yield Buffer.concat([MAGIC, iv]);
  yield cipher.update(frame('aura.db', dbBytes.length));
  yield cipher.update(dbBytes);
  for (const { name } of uploads.files) {
    const bytes = await uploads.read(name);
    if (!bytes) continue; // deleted by staff while the backup was running
    yield cipher.update(frame(name, bytes.length));
    yield cipher.update(bytes);
  }
  cipher.final();
  yield cipher.getAuthTag();
}

/** Decrypt a backup into destDir (aura.db + uploads/). Throws if the key is wrong or any byte was changed. */
async function extractBackup(file: string, destDir: string): Promise<void> {
  const damaged = new Error('This backup is damaged, or FIELD_ENCRYPTION_KEY is not the key it was made with.');
  const bytes = fs.statSync(file).size;
  if (bytes < HEADER_BYTES + TAG_BYTES) throw damaged;
  const header = Buffer.alloc(HEADER_BYTES);
  const tag = Buffer.alloc(TAG_BYTES);
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, header, 0, HEADER_BYTES, 0);
  fs.readSync(fd, tag, 0, TAG_BYTES, bytes - TAG_BYTES);
  fs.closeSync(fd);
  if (!header.subarray(0, MAGIC.length).equals(MAGIC)) throw damaged;

  const decipher = crypto.createDecipheriv('aes-256-gcm', requireKey(), header.subarray(MAGIC.length), {
    authTagLength: TAG_BYTES,
  });
  decipher.setAuthTag(tag);
  fs.mkdirSync(path.join(destDir, 'uploads'), { recursive: true });

  let buf = Buffer.alloc(0);
  let target = '';
  let left = 0;
  const input = fs.createReadStream(file, { start: HEADER_BYTES, end: bytes - TAG_BYTES - 1 });
  for await (const chunk of input) {
    buf = Buffer.concat([buf, decipher.update(chunk as Buffer)]);
    while (buf.length > 0) {
      if (!target) {
        if (buf.length < 4) break;
        const headLength = buf.readUInt32BE(0);
        if (headLength > 4096) throw damaged;
        if (buf.length < 4 + headLength) break;
        let head: { name: string; size: number };
        try {
          head = JSON.parse(buf.subarray(4, 4 + headLength).toString('utf8'));
        } catch {
          throw damaged;
        }
        if (typeof head.name !== 'string' || !Number.isSafeInteger(head.size)) throw damaged;
        target = head.name === 'aura.db' ? path.join(destDir, 'aura.db') : path.join(destDir, 'uploads', path.basename(head.name));
        left = head.size;
        buf = buf.subarray(4 + headLength);
      }
      const part = buf.subarray(0, left);
      fs.appendFileSync(target, part);
      left -= part.length;
      buf = buf.subarray(part.length);
      if (left > 0) break;
      target = '';
    }
  }
  try {
    decipher.final();
  } catch {
    throw damaged;
  }
}

/** Decrypt into a clean folder and check that the database inside opens and is intact. */
async function extractAndCheck(file: string, destDir: string): Promise<void> {
  fs.rmSync(destDir, { recursive: true, force: true });
  await extractBackup(file, destDir);
  const copy = new Database(path.join(destDir, 'aura.db'), { fileMustExist: true });
  try {
    if (copy.pragma('integrity_check', { simple: true }) !== 'ok') throw new Error('The database in this backup is corrupt.');
  } finally {
    copy.close();
  }
}

export function listBackups(backupDir: string): BackupFile[] {
  if (!fs.existsSync(backupDir)) return [];
  return fs
    .readdirSync(backupDir)
    .filter((name) => FILE_PATTERN.test(name))
    .sort()
    .reverse()
    .map((file) => {
      const stat = fs.statSync(path.join(backupDir, file));
      return { file, sizeBytes: stat.size, createdAt: stat.mtime.toISOString() };
    });
}

/** Write one encrypted file with the database and all uploads, prove it can be restored, then drop the oldest. */
export async function createBackup(
  source: Database.Database,
  uploads: UploadSource,
  dataDir: string,
  backupDir: string,
  filesInMemory = false,
): Promise<BackupFile> {
  const key = requireKey();
  fs.mkdirSync(backupDir, { recursive: true });

  // shortcut: the database is held in memory while it is encrypted, switch to a streamed copy above ~500 MB
  const dbBytes = source.serialize();
  const total = uploads.files.reduce((sum, f) => sum + f.sizeBytes, dbBytes.length);
  // One copy for the backup, one for the restore check, and room for the live database to keep working.
  const free = filesInMemory
    ? process.availableMemory()
    : Math.min(...[backupDir, dataDir].map((dir) => fs.statfsSync(dir)).map((disk) => disk.bavail * disk.bsize));
  if (free < total * 3) throw new Error(filesInMemory ? 'Not enough memory for a backup. Raise the Cloud Run memory limit.' : 'Not enough free disk space for a backup.');

  const name = `aura-${new Date().toISOString().replace(/[:.]/g, '-')}.aurabk`;
  const partial = path.join(backupDir, `${name}.partial`);
  const checkDir = path.join(dataDir, '.backup-check');
  try {
    await pipeline(Readable.from(encryptedArchive(dbBytes, uploads, key)), fs.createWriteStream(partial, { mode: 0o600 }));
    await extractAndCheck(partial, checkDir);
    fs.renameSync(partial, path.join(backupDir, name));
  } finally {
    fs.rmSync(partial, { force: true });
    fs.rmSync(checkDir, { recursive: true, force: true });
  }
  const backups = listBackups(backupDir);
  // One per day, the newest, so repeated manual backups never push out earlier days.
  const day = (b: BackupFile) => b.file.slice(5, 15);
  const keepDays = [...new Set(backups.map(day))].slice(0, filesInMemory ? 1 : KEEP_DAYS);
  for (const [i, b] of backups.entries()) {
    const newerSameDay = i > 0 && day(backups[i - 1]) === day(b);
    if (newerSameDay || !keepDays.includes(day(b))) fs.rmSync(path.join(backupDir, b.file), { force: true });
  }
  return backups[0];
}

/**
 * Replace the database and uploads in dataDir with those from a backup. The server must be stopped.
 * Current data is moved aside, never deleted; the returned path says where.
 */
export async function restoreBackup(file: string, dataDir: string): Promise<string> {
  fs.mkdirSync(dataDir, { recursive: true });
  const staged = path.join(dataDir, '.restore');
  const livePath = path.join(dataDir, 'aura.db');
  try {
    await extractAndCheck(file, staged);
    const copy = new Database(path.join(staged, 'aura.db'));
    copy.exec('DELETE FROM admin_sessions'); // sessions ended since the backup must stay ended
    copy.pragma('journal_mode = DELETE');
    copy.close();

    if (fs.existsSync(livePath)) {
      const live = new Database(livePath);
      try {
        // Leaving WAL mode needs sole access, so this fails while the server is running.
        live.pragma('journal_mode = DELETE');
      } catch (err) {
        if (String((err as { code?: string }).code).startsWith('SQLITE_BUSY')) {
          throw new Error('Stop the server first, then run the restore again.');
        }
        // A damaged database is a normal reason to restore: carry on.
      } finally {
        live.close();
      }
    }

    const asideDir = path.join(dataDir, `before-restore-${new Date().toISOString().replace(/[:.]/g, '-')}`);
    fs.mkdirSync(asideDir);
    for (const name of ['aura.db', 'aura.db-wal', 'aura.db-shm', 'uploads']) {
      if (fs.existsSync(path.join(dataDir, name))) fs.renameSync(path.join(dataDir, name), path.join(asideDir, name));
    }
    for (const name of ['aura.db', 'uploads']) fs.renameSync(path.join(staged, name), path.join(dataDir, name));
    return asideDir;
  } finally {
    fs.rmSync(staged, { recursive: true, force: true });
  }
}
