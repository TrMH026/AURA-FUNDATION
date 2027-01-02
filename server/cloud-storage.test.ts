import assert from 'node:assert/strict';
import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import Database from 'better-sqlite3';
import { botCheckFetch } from '../src/botCheck.ts';

// Real server processes against a small stand-in for the Cloud Storage API. Each start gets an empty
// folder, as on Cloud Run.
const SERVER = path.resolve('server.ts');
const objects = new Map<string, { bytes: Buffer; generation: number }>();
let generation = 1000;
let failWith = 0;
const bucket = http.createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const body = Buffer.concat(chunks);
  const url = new URL(req.url!, 'http://x');
  const name = url.searchParams.get('name') ?? decodeURIComponent(url.pathname.split('/o/')[1] ?? '');
  const existing = objects.get(name);
  if (failWith) res.writeHead(failWith).end();
  else if (req.method === 'POST') {
    const wanted = url.searchParams.get('ifGenerationMatch');
    if (wanted !== null && Number(wanted) !== (existing?.generation ?? 0)) res.writeHead(412).end();
    else {
      objects.set(name, { bytes: body, generation: ++generation });
      res.end(JSON.stringify({ generation: String(generation) }));
    }
  } else if (!existing) res.writeHead(404).end();
  else if (req.method === 'DELETE') {
    objects.delete(name);
    res.writeHead(204).end();
  } else if (url.searchParams.get('alt') === 'media') {
    res.writeHead(200, { 'x-goog-generation': String(existing.generation) }).end(existing.bytes);
  } else res.end(JSON.stringify({ generation: String(existing.generation) }));
});
bucket.listen(0);
await once(bucket, 'listening');

const children: ChildProcess[] = [];
after(() => {
  for (const child of children) child.kill('SIGKILL');
  bucket.close();
});

async function start(...args: string[]) {
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  const child = spawn(process.execPath, [SERVER, ...args], {
    cwd: fs.mkdtempSync(path.join(os.tmpdir(), 'aura-cloud-')),
    env: {
      ...process.env,
      PORT: String(port),
      GCS_BUCKET: 'test-bucket',
      STORAGE_EMULATOR_HOST: `http://127.0.0.1:${(bucket.address() as AddressInfo).port}`,
      ADMIN_PASSCODE: 'test-setup-code',
      FIELD_ENCRYPTION_KEY: 'test-only-key-0123456789abcdef',
    },
  });
  children.push(child);
  const exited = once(child, 'exit').then(([code]) => code as number | null);
  const ready = new Promise<boolean>((resolve) => {
    child.stdout.on('data', (d) => String(d).includes('listening') && resolve(true));
    void exited.then(() => resolve(false));
  });
  const base = `http://127.0.0.1:${port}`;
  const subscribe = (email: string) =>
    botCheckFetch(`${base}/api/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, consentGiven: true }),
    });
  return { child, exited, ready: await ready, base, subscribe };
}

function savedSubscribers(): number {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aura-read-')), 'copy.db');
  fs.writeFileSync(file, objects.get('aura.db')!.bytes);
  const copy = new Database(file);
  const count = copy.prepare('SELECT COUNT(*) FROM newsletter_subscribers').pluck().get() as number;
  copy.close();
  return count;
}

test('an answered request survives a sudden stop, and overlapping versions cannot overwrite each other', async () => {
  const first = await start();
  assert.equal(first.ready, true);
  const replies = await Promise.all(Array.from({ length: 10 }, (_, i) => first.subscribe(`p${i}@t.org`)));
  assert.equal(replies.every((r) => r.ok), true);
  first.child.kill('SIGKILL');
  assert.equal(savedSubscribers(), 10);

  // Same start data in both; the second one saves at startup, so the first is now out of date.
  const older = await start();
  const newer = await start();
  assert.equal((await newer.subscribe('kept@t.org')).ok, true);
  const refused = await older.subscribe('refused@t.org');
  assert.equal(refused.status, 503);
  assert.match(((await refused.json()) as { error: string }).error, /could not confirm/);
  assert.equal(await older.exited, 1);
  assert.equal(savedSubscribers(), 11);

  // Storage outage: the visitor is told, and the next successful save includes the change.
  failWith = 500;
  assert.equal((await newer.subscribe('outage@t.org')).status, 503);
  const duringOutage = await start();
  assert.equal(duringOutage.ready, false);
  assert.notEqual(await duringOutage.exited, 0);
  failWith = 0;
  assert.equal((await fetch(`${newer.base}/api/auth/status`)).status, 200);
  assert.equal(savedSubscribers(), 12);
});

test('uploads, backups and deletes use the bucket, so another instance sees them', async () => {
  process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), 'aura-totp-'))); // security.ts opens ./data/aura.db
  const { generateTotpCode } = await import('./security.ts');
  const server = await start();
  let token = '';
  const api = async (method: string, url: string, body?: object) => {
    const send = url === '/api/auth/claim-admin' ? botCheckFetch : fetch;
    const res = await send(server.base + url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, json: (await res.json()) as Record<string, any> };
  };
  const claim = { email: 'a@t.org', fullName: 'Admin', password: 'Testpass12345', setupCode: 'test-setup-code' };
  token = (await api('POST', '/api/auth/claim-admin', claim)).json.token;
  const { secret } = (await api('POST', '/api/auth/totp/setup')).json;
  assert.equal((await api('POST', '/api/auth/totp/confirm', { code: generateTotpCode(secret) })).status, 200);

  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(100)]);
  const uploaded = await api('POST', '/api/admin/upload', { originalName: 'a.png', kind: 'image', dataBase64: png.toString('base64') });
  assert.equal(uploaded.status, 201);
  const { id, fileName, url } = uploaded.json.file;
  assert.deepEqual(objects.get(`uploads/${fileName}`)!.bytes, png);

  const photo = { imageUrl: url, captionEn: 'Tree planting', photoDate: '2027-01-05' };
  assert.equal((await api('POST', '/api/admin/gallery', photo)).status, 400); // no consent confirmed
  const published = await api('POST', '/api/admin/gallery', { ...photo, consentRecorded: true });
  assert.equal(published.status, 201);
  assert.equal((await api('GET', '/api/public/bootstrap')).json.gallery[0].captionEn, 'Tree planting');
  assert.equal((await api('DELETE', `/api/admin/gallery/${published.json.gallery[0].id}`)).status, 200);
  assert.deepEqual((await api('GET', '/api/public/bootstrap')).json.gallery, []);

  const bootstrap = async () => (await api('GET', '/api/public/bootstrap')).json;
  const video = { titleEn: 'Field visit', videoUrl: 'https://youtu.be/abcdefghi_1' };
  assert.equal((await api('POST', '/api/admin/videos', video)).status, 400); // no consent confirmed
  assert.equal((await api('POST', '/api/admin/videos', { ...video, videoUrl: 'https://example.org/x', consentRecorded: true })).status, 400);
  const draft = (await api('POST', '/api/admin/videos', { ...video, status: 'Draft' })).json.videos[0];
  assert.deepEqual((await bootstrap()).videos, []); // drafts stay private
  const saved = await api('POST', '/api/admin/videos', { ...draft, status: 'Published', consentRecorded: true });
  assert.deepEqual([saved.status, saved.json.videos.length], [201, 1]); // edited, not duplicated
  assert.equal((await bootstrap()).videos[0].titleEn, 'Field visit');
  assert.equal((await api('DELETE', `/api/admin/videos/${draft.id}`)).status, 200);
  assert.deepEqual((await bootstrap()).videos, []);

  const socialLinks = { tiktok: 'https://www.tiktok.com/@aura', x: 'https://x.com/aura' };
  assert.equal((await api('PUT', '/api/admin/legal-profile', { socialLinks })).status, 200);
  const links = (await bootstrap()).legal.socialLinks;
  assert.deepEqual([links.tiktok, links.x], [socialLinks.tiktok, socialLinks.x]);
  assert.equal((await api('PUT', '/api/admin/legal-profile', { socialLinks: { x: 'javascript:alert(1)' } })).status, 400);

  const other = await start();
  const seen = await fetch(other.base + url);
  assert.equal(seen.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await seen.arrayBuffer()), png);
  assert.equal((await fetch(`${other.base}/uploads/img-none.png`)).status, 404);
  other.child.kill('SIGKILL');
  await other.exited;
  // `other` saved at startup, so `server` is out of date: sign in again on a fresh instance is what staff would see.
  const stale = await api('POST', '/api/admin/backups');
  assert.equal(stale.status, 503);
  await server.exited;

  const fresh = await start();
  server.base = fresh.base;
  const backup = await api('POST', '/api/admin/backups'); // the session itself survived the restart
  assert.equal(backup.status, 201);
  assert.equal(backup.json.backups.cloud, true);
  assert.equal(backup.json.backups.backups[0].sizeBytes > objects.get('aura.db')!.bytes.length, true);
  assert.equal((await api('DELETE', `/api/admin/uploads/${id}`)).status, 200);
  assert.equal(objects.has(`uploads/${fileName}`), false);
});

test('the development preview never touches the live bucket', async () => {
  const before = new Map(objects);
  const preview = await start('--dev');
  assert.equal(preview.ready, true);
  assert.equal((await preview.subscribe('preview@t.org')).ok, true);
  assert.deepEqual(objects, before);
});
