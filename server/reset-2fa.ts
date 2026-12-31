import { db, deleteUserSessions, initializeDatabase, resetTwoFactor, writeAuditLog } from './db.ts';

// For the case where the only Super Administrator has lost both the phone and the recovery codes.
initializeDatabase();
const email = (process.argv[2] || '').trim().toLowerCase();
const user = db.prepare('SELECT id, email FROM admin_users WHERE email = ?').get(email) as { id: string; email: string } | undefined;
if (!user) {
  console.error('Usage: npm run reset-2fa -- staff@email   (no account found with this email)');
  process.exit(1);
}
resetTwoFactor(user.id);
deleteUserSessions(user.id);
writeAuditLog('system', 'System', 'RESET_2FA', 'admin_users', user.id, `Two-factor authentication reset from the server for ${user.email}`);
console.log('Two-factor authentication was reset. It must be set up again at the next sign-in.');
