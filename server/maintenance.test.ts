import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

// db.ts opens ./data/aura.db, so work in a throwaway folder and never touch the real database.
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), 'aura-test-')));
process.env.FIELD_ENCRYPTION_KEY = 'test-only-key-0123456789abcdef';
delete process.env.BACKUP_DIR;
const { default: Database } = await import('better-sqlite3');
const { db, initializeDatabase, insertUploadedFile, UPLOADS_DIR } = await import('./db.ts');
const { KEEP_DAYS, listBackups, restoreBackup } = await import('./backup.ts');
const { BACKUP_DIR, purgeExpiredData, runBackup } = await import('./maintenance.ts');
initializeDatabase();

const count = (table: string) => (db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as { c: number }).c;

test('a backup restores the database and uploads, and shows nothing without the key', async () => {
  const photo = Buffer.alloc(200_000, 7);
  fs.writeFileSync(path.join(UPLOADS_DIR, 'photo.png'), photo);
  fs.writeFileSync(path.join(UPLOADS_DIR, 'empty.pdf'), '');
  for (const fileName of ['photo.png', 'empty.pdf', 'missing.png']) {
    insertUploadedFile({ id: fileName, fileName, originalName: fileName, fileType: 'image', mimeType: 'x', sizeBytes: 1, url: fileName, uploadedBy: 'x', createdAt: 'x' });
  }
  db.prepare("INSERT INTO settings (key, value_json, updated_at) VALUES ('marker', 'visible-marker', 'x')").run();
  db.prepare("INSERT INTO admin_sessions (token, user_id, expires_at, created_at) VALUES ('t', 'u', 9e15, 'x')").run();

  const { file } = await runBackup();
  const backupPath = path.join(BACKUP_DIR, file);
  const raw = fs.readFileSync(backupPath);
  assert.equal(raw.includes('visible-marker') || raw.includes('SQLite format') || raw.includes('photo.png'), false);
  assert.equal(fs.existsSync(path.resolve('data/.backup-check')), false);

  // Into a folder that already has other data: that data is set aside, not lost.
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-restore-'));
  fs.writeFileSync(path.join(target, 'aura.db'), 'a damaged database');
  const aside = await restoreBackup(backupPath, target);
  assert.equal(fs.readFileSync(path.join(aside, 'aura.db'), 'utf8'), 'a damaged database');
  assert.deepEqual(fs.readFileSync(path.join(target, 'uploads', 'photo.png')), photo);
  assert.equal(fs.statSync(path.join(target, 'uploads', 'empty.pdf')).size, 0);
  const restored = new Database(path.join(target, 'aura.db'));
  assert.deepEqual(restored.prepare("SELECT value_json AS v FROM settings WHERE key = 'marker'").get(), { v: 'visible-marker' });
  assert.deepEqual(restored.prepare('SELECT COUNT(*) AS c FROM admin_sessions').get(), { c: 0 });
  restored.close();
});

test('a changed file, a wrong key or a running server stops the restore and leaves data alone', async () => {
  const backupPath = path.join(BACKUP_DIR, listBackups(BACKUP_DIR)[0].file);
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-restore-'));
  fs.writeFileSync(path.join(target, 'aura.db'), 'keep me');

  const bytes = fs.readFileSync(backupPath);
  bytes[bytes.length - 40] ^= 1;
  const changed = path.join(target, 'changed.aurabk');
  fs.writeFileSync(changed, bytes);
  await assert.rejects(restoreBackup(changed, target), /damaged/);

  const key = process.env.FIELD_ENCRYPTION_KEY;
  process.env.FIELD_ENCRYPTION_KEY = 'another-key-0123456789abcdef';
  await assert.rejects(restoreBackup(backupPath, target), /damaged/);
  process.env.FIELD_ENCRYPTION_KEY = '';
  await assert.rejects(runBackup(), /FIELD_ENCRYPTION_KEY/);
  process.env.FIELD_ENCRYPTION_KEY = key;
  assert.equal(fs.readFileSync(path.join(target, 'aura.db'), 'utf8'), 'keep me');

  await assert.rejects(restoreBackup(backupPath, path.resolve('data')), /Stop the server/);
  assert.equal(count('settings') > 0, true);
});

test('one backup per day is kept, for the newest seven days', async () => {
  const older = Array.from({ length: 8 }, (_, i) => `aura-2026-01-0${i + 1}T00-00-00-000Z.aurabk`);
  for (const name of older) fs.writeFileSync(path.join(BACKUP_DIR, name), 'x');
  await runBackup();
  const { file } = await runBackup();
  assert.deepEqual(listBackups(BACKUP_DIR).map((b) => b.file), [file, ...older.reverse().slice(0, KEEP_DAYS - 1)]);
  assert.equal(fs.readdirSync(BACKUP_DIR).length, KEEP_DAYS);
});

test('retention removes the person after the promised period and keeps amounts and approved hours', () => {
  const gift = (id: string, type: string, created: string, cancelled: string | null) =>
    db.prepare(`
      INSERT INTO donations (id, reference_code, idempotency_key, donation_type, amount, currency, amount_bdt, allocation_type,
        payment_method, status, donor_name, donor_email, sandbox_mode, created_at, recurring_cancelled_at)
      VALUES (?, ?, ?, ?, 1000, 'BDT', 1000, 'general', 'x', 'verified', 'Name', 'd@t.org', 0, ?, ?)
    `).run(id, id, id, type, created, cancelled);
  gift('old', 'one-time', '2019-12-30T00:00:00.000Z', null);
  gift('recent', 'one-time', '2020-01-02T00:00:00.000Z', null);
  gift('active', 'recurring', '2015-01-01T00:00:00.000Z', null);
  gift('ended', 'recurring', '2015-01-01T00:00:00.000Z', '2016-01-01T00:00:00.000Z');
  const hours = (id: string, status: string, created: string) =>
    db.prepare(`
      INSERT INTO volunteer_hours (id, volunteer_name, volunteer_email, district, activity_title, activity_date, hours, status, created_at)
      VALUES (?, 'Name', 'v@t.org', 'Dhaka', 'x', '2023-01-01', 5, ?, ?)
    `).run(id, status, created);
  hours('H-old', 'Approved', '2023-12-30T00:00:00.000Z');
  hours('H-pending', 'Pending', '2023-12-30T00:00:00.000Z');
  hours('H-recent', 'Approved', '2024-01-02T00:00:00.000Z');
  for (const [id, type] of [['S-vol', 'volunteer'], ['S-contact', 'contact']]) {
    db.prepare(`
      INSERT INTO submissions (id, tracking_code, form_type, full_name, email, organization, district, subject, message, created_at)
      VALUES (?, ?, ?, 'n', 'e', '', '', '', '', '2023-01-01T00:00:00.000Z')
    `).run(id, id, type);
  }

  const now = new Date('2026-12-31T00:00:00.000Z');
  assert.equal(purgeExpiredData(now), 5);
  const names = db.prepare("SELECT id FROM donations WHERE donor_email = '' ORDER BY id").pluck().all();
  assert.deepEqual(names, ['ended', 'old']);
  assert.equal(db.prepare('SELECT SUM(amount_bdt) FROM donations').pluck().get(), 4000);
  assert.deepEqual(db.prepare('SELECT id, volunteer_email AS e, hours AS h FROM volunteer_hours ORDER BY id').all(), [
    { id: 'H-old', e: '', h: 5 },
    { id: 'H-recent', e: 'v@t.org', h: 5 },
  ]);
  assert.deepEqual(db.prepare('SELECT id FROM submissions').pluck().all(), ['S-contact']);
  assert.equal(purgeExpiredData(now), 0);
});
