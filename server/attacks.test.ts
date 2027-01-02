// Runs the real server in an empty folder and attacks it the way bots do.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { botCheckFetch } from '../src/botCheck.ts';

const PORT = 3900 + (process.pid % 90);
const BASE = `http://127.0.0.1:${PORT}`;
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-attack-'));
let server: ChildProcess;

before(async () => {
  fs.mkdirSync(path.join(cwd, 'dist'));
  fs.writeFileSync(path.join(cwd, 'dist/index.html'), '<title>AURA</title>');
  const env = { ...process.env, PORT: String(PORT), ADMIN_PASSCODE: 'setup-code', FIELD_ENCRYPTION_KEY: 'test-only-key-0123456789abcdef' };
  for (const key of ['NODE_ENV', 'GCS_BUCKET', 'GEMINI_API_KEY', 'NODE_TEST_CONTEXT'] as const) delete (env as NodeJS.ProcessEnv)[key];
  server = spawn(process.execPath, [path.resolve('server.ts')], { cwd, env, stdio: 'ignore' });
  for (let i = 0; i < 150; i += 1) {
    if (await fetch(`${BASE}/robots.txt`).then((r) => r.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('The server did not start.');
});

after(async () => {
  const closed = new Promise((resolve) => server.once('exit', resolve));
  server.kill();
  await closed;
  fs.rmSync(cwd, { recursive: true, force: true });
});

/** Each test uses its own visitor address, as the proxy in front of Cloud Run would report it. */
const post = (url: string, ip: string, body: unknown = {}, headers: Record<string, string> = {}) =>
  fetch(BASE + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const get = (url: string, ip: string, headers: Record<string, string> = {}) =>
  fetch(BASE + url, { headers: { 'X-Forwarded-For': ip, ...headers } });

test('other spellings of a URL share one rate limit', async () => {
  const spellings = ['/api/auth/login', '/api/auth/login/', '/API/auth/login', '/api/AUTH/Login/'];
  const codes: number[] = [];
  for (let i = 0; i < 24; i += 1) codes.push((await post(spellings[i % 4], '10.0.0.1')).status);
  assert.equal(codes.filter((c) => c === 429).length, 4);
});

test('receipt codes cannot be guessed in bulk', async () => {
  const codes: number[] = [];
  for (let i = 0; i < 40; i += 1) codes.push((await get(`/api/public/donations/receipt/AURA-${i}`, '10.0.0.2')).status);
  assert.ok(codes.includes(429));
});

test('one IPv6 network counts as one visitor', async () => {
  const codes: number[] = [];
  for (let i = 0; i < 24; i += 1) codes.push((await post('/api/auth/login', `2001:db8:1:2::${i.toString(16)}`)).status);
  assert.ok(codes.includes(429));
});

test('large bodies are refused before anyone signs in', async () => {
  const big = JSON.stringify({ dataBase64: 'A'.repeat(1_000_000) });
  assert.equal((await post('/api/admin/upload', '10.0.0.3', big)).status, 401);
  assert.equal((await post('/api/submissions', '10.0.0.3', big)).status, 413);
});

test('forms refuse a script that skips the bot check, and accept one proof once', async () => {
  const email = { email: 'a@example.org', consentGiven: true };
  assert.equal((await post('/api/newsletter/subscribe', '10.0.0.4', email)).status, 403);

  let sent = '';
  const capture: typeof fetch = (input, init) => {
    sent = new Headers(init?.headers).get('X-Bot-Check') ?? sent;
    return fetch(input, init);
  };
  const ok = await botCheckFetch(`${BASE}/api/newsletter/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(email),
  }, capture);
  assert.equal(ok.status, 201);
  assert.ok(sent);
  assert.equal((await post('/api/newsletter/subscribe', '10.0.0.4', email, { 'X-Bot-Check': sent })).status, 403);
  assert.equal((await post('/api/newsletter/subscribe', '10.0.0.4', email, { 'X-Bot-Check': `9999999999999.00.${'0'.repeat(64)}:1` })).status, 403);
});

test('vulnerability scanners get 404, pages still load', async () => {
  for (const url of ['/.env', '/.git/config', '/wp-login.php', '/wp-admin/', '/backup.sql']) {
    assert.equal((await get(url, '10.0.0.5')).status, 404, url);
  }
  assert.equal((await get('/projects/AURA-001', '10.0.0.5')).status, 200);
});

test('AI training crawlers are refused, search engines are not', async () => {
  const as = async (agent: string) => (await get('/', '10.0.0.6', { 'User-Agent': agent })).status;
  assert.equal(await as('Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)'), 403);
  assert.equal(await as('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), 200);
  const robots = await (await get('/robots.txt', '10.0.0.6', { 'User-Agent': 'GPTBot' })).text();
  assert.match(robots, /User-agent: GPTBot/);
});

test('errors do not reveal server file paths', async () => {
  const body = await (await get('/%E0%A4%A', '10.0.0.7')).text();
  assert.doesNotMatch(body, /node_modules|at .*\.[jt]s/);
});
