import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

// db.ts opens ./data/aura.db, so work in a throwaway folder and never touch the real database.
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), 'aura-test-')));
const { applyDonationToTotals, computeFinancialTransparency, db, deleteUserSessions, getAdminSessionUser, getProjectById, initializeDatabase, listProjects, saveAdminSession } =
  await import('./db.ts');
initializeDatabase();

const projectId = listProjects()[0].projectId;
const received = () => getProjectById(projectId)!.fundingReceivedBdt;

function insertGift(id: string, sandbox: 0 | 1, project: string | null) {
  db.prepare(`
    INSERT INTO donations (id, reference_code, idempotency_key, donation_type, amount, currency, amount_bdt,
      allocation_type, project_id, payment_method, status, donor_name, donor_email, sandbox_mode, created_at)
    VALUES (?, ?, ?, 'one-time', 1000, 'BDT', 1000, ?, ?, 'x', 'verified', 'n', 'e', ?, '2026-12-01')
  `).run(id, id, id, project ? 'project' : 'general', project, sandbox);
  return db.prepare('SELECT * FROM donations WHERE id = ?').get(id) as Record<string, unknown>;
}

test('sandbox gifts never change public totals; real ones do and can be reversed', () => {
  const start = received();
  const general = computeFinancialTransparency().fundsReceivedBdt;
  applyDonationToTotals(insertGift('S1', 1, projectId), 1);
  insertGift('S2', 1, null);
  assert.equal(received(), start);
  assert.equal(computeFinancialTransparency().fundsReceivedBdt, general);

  const real = insertGift('R1', 0, projectId);
  applyDonationToTotals(real, 1);
  assert.equal(received(), start + 1000);
  applyDonationToTotals(real, -1);
  assert.equal(received(), start);
});

test('old sandbox gifts are removed from project totals exactly once', () => {
  db.prepare("DELETE FROM settings WHERE key = 'sandbox_totals_removed_v1'").run();
  db.prepare('UPDATE projects SET funding_received_bdt = 5000 WHERE project_id = ?').run(projectId);
  initializeDatabase();
  assert.equal(received(), 4000);
  initializeDatabase();
  assert.equal(received(), 4000);
});

test('sessions are stored hashed and can be revoked except the current one', () => {
  db.prepare("INSERT INTO admin_users (id, email, full_name, role, password_hash, created_at) VALUES ('U1','u@t.org','U','Finance Officer','x','2026-12-01')").run();
  for (const token of ['old', 'current']) saveAdminSession(token, 'U1', Date.now() + 60_000);
  assert.equal(db.prepare("SELECT 1 FROM admin_sessions WHERE token = 'old'").get(), undefined);
  deleteUserSessions('U1', 'current');
  assert.equal(getAdminSessionUser('old'), null);
  assert.equal(getAdminSessionUser('current')?.id, 'U1');
});
