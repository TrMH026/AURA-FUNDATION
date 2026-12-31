import fs from 'node:fs';
import type { NextFunction, Request, Response } from 'express';

// Cloud Run erases local files whenever an instance stops. With GCS_BUCKET set, the bucket holds the real copy:
// the database is loaded at start and saved again before any request that changed it is answered.
// This file must not import db.ts, which waits for loadDatabase().

const BUCKET = (process.env.GCS_BUCKET || '').trim();
const EMULATOR = process.env.STORAGE_EMULATOR_HOST;
const API = EMULATOR || 'https://storage.googleapis.com';
const DB_OBJECT = 'aura.db';

/** Off in dev mode, so the AI Studio preview, which may get the same secrets, never touches live records. */
export const cloudEnabled = Boolean(BUCKET) && !process.argv.includes('--dev');
/** On Cloud Run without a bucket: everything entered is lost at the next restart. */
export const temporaryStorage = Boolean(process.env.K_SERVICE) && !cloudEnabled;

/** Another instance saved a newer database, so this one must restart and load it. */
class NewerVersionError extends Error {}

let token = { value: '', expiresAt: 0 };
async function getToken(): Promise<string> {
  if (EMULATOR) return 'emulator';
  if (token.expiresAt < Date.now()) {
    const res = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', {
      headers: { 'Metadata-Flavor': 'Google' },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`No Google Cloud access token (HTTP ${res.status}).`);
    const json = (await res.json()) as { access_token: string; expires_in: number };
    token = { value: json.access_token, expiresAt: Date.now() + (json.expires_in - 60) * 1000 };
  }
  return token.value;
}

/** Call the Cloud Storage JSON API, retrying the failures Google says are temporary. */
async function call(method: string, url: string, body?: Buffer): Promise<globalThis.Response> {
  for (const wait of [300, 800, 2_000, 0]) {
    try {
      const res = await fetch(API + url, {
        method,
        body: body && new Uint8Array(body),
        headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/octet-stream' },
        signal: AbortSignal.timeout(20_000),
      });
      if (![401, 408, 429].includes(res.status) && res.status < 500) return res;
      if (res.status === 401) token.expiresAt = 0;
      if (!wait) return res;
    } catch (err) {
      if (!wait) throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  throw new Error('unreachable');
}

const objectUrl = (name: string) => `/storage/v1/b/${BUCKET}/o/${encodeURIComponent(name)}`;

async function put(name: string, body: Buffer, onlyIfGeneration?: string): Promise<string> {
  const condition = onlyIfGeneration === undefined ? '' : `&ifGenerationMatch=${onlyIfGeneration}`;
  const res = await call('POST', `/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(name)}${condition}`, body);
  if (res.status === 412) throw new NewerVersionError('Another instance saved newer data.');
  if (!res.ok) throw new Error(`Cloud Storage could not save ${name} (HTTP ${res.status}).`);
  return ((await res.json()) as { generation: string }).generation;
}

// ---------------------------------------------------------------- database

let generation = '0'; // 0 means "the object must not exist yet"
let savedChanges = -1;
let source: { serialize: () => Buffer; changes: () => number } | null = null;
let current: Promise<void> | null = null;
let next: Promise<void> | null = null;

/** Fetch the database before it is opened. Any failure stops the start: an empty site must never replace real data. */
export async function loadDatabase(dbPath: string): Promise<void> {
  if (!cloudEnabled) return;
  const res = await call('GET', `${objectUrl(DB_OBJECT)}?alt=media`);
  if (res.status === 404) return; // first start with this bucket
  const found = res.headers.get('x-goog-generation');
  if (!res.ok || !found) throw new Error(`Cloud Storage could not load the database (HTTP ${res.status}).`);
  const bytes = Buffer.from(await res.arrayBuffer());
  for (const suffix of ['', '-wal', '-shm']) fs.rmSync(dbPath + suffix, { force: true });
  fs.writeFileSync(dbPath, bytes);
  generation = found;
}

export function setDatabaseSource(value: NonNullable<typeof source>): void {
  source = value;
}

async function upload(): Promise<void> {
  const changes = source!.changes();
  generation = await put(DB_OBJECT, source!.serialize(), generation);
  savedChanges = changes;
}

/** Resolves once every change made before this call is in the bucket. Simultaneous callers share one upload. */
export function saveDatabase(): Promise<void> {
  if (!cloudEnabled) return Promise.resolve();
  const start = () => (current = upload().finally(() => (current = null)));
  if (!current) return start();
  next ??= current
    .catch(() => {})
    .then(() => {
      next = null;
      return start();
    });
  return next;
}

export function saveIfChanged(): Promise<void> {
  return cloudEnabled && source!.changes() !== savedChanges ? saveDatabase() : Promise.resolve();
}

/** Cloud Run starts a fresh instance after this exit, and that one loads the newest database. */
function restartSoon(reason: string): void {
  console.warn(`Restarting: ${reason}`);
  setTimeout(() => process.exit(1), 500);
}

/** Hold each response until its changes are saved, so "saved" is never shown for data that could vanish. */
export function saveBeforeResponding(_req: Request, res: Response, nextHandler: NextFunction): void {
  if (!cloudEnabled) {
    nextHandler();
    return;
  }
  const end = res.end.bind(res) as (...args: unknown[]) => Response;
  res.end = ((...args: unknown[]) => {
    if (source!.changes() === savedChanges) return end(...args);
    saveIfChanged().then(
      () => end(...args),
      (err: unknown) => {
        console.error('Saving to Cloud Storage failed:', err);
        if (err instanceof NewerVersionError) restartSoon(err.message);
        if (res.headersSent) {
          res.destroy();
          return;
        }
        for (const name of res.getHeaderNames()) if (/^(content-|etag|location)/i.test(name) && name !== 'content-security-policy') res.removeHeader(name);
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        end(JSON.stringify({ error: 'We could not confirm that this was saved. Wait a minute, check, then try again.' }));
      },
    );
    return res;
  }) as typeof res.end;
  nextHandler();
}

/** During a new deployment two versions overlap briefly; the one holding older data restarts. */
export async function restartIfOutdated(): Promise<void> {
  if (!cloudEnabled || current || next) return;
  const res = await call('GET', `${objectUrl(DB_OBJECT)}?fields=generation`);
  if (!res.ok || current || next) return;
  const latest = ((await res.json()) as { generation: string }).generation;
  if (latest !== generation) restartSoon('Another instance saved newer data.');
}

// ---------------------------------------------------------------- uploaded files

export async function putUpload(name: string, bytes: Buffer): Promise<void> {
  await put(`uploads/${name}`, bytes);
}

export async function getUpload(name: string): Promise<Buffer | null> {
  const res = await call('GET', `${objectUrl(`uploads/${name}`)}?alt=media`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Cloud Storage could not read ${name} (HTTP ${res.status}).`);
  return Buffer.from(await res.arrayBuffer());
}

export async function removeUpload(name: string): Promise<void> {
  const res = await call('DELETE', objectUrl(`uploads/${name}`));
  if (!res.ok && res.status !== 404) throw new Error(`Cloud Storage could not delete ${name} (HTTP ${res.status}).`);
}
