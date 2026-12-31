import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface TwoFactorSetupProps {
  authToken: string;
  email: string;
  onDone: () => void;
  onSignOut: () => void;
}

/** Shown instead of the panel until the signed-in account has two-factor authentication. */
export function TwoFactorSetup({ authToken, email, onDone, onSignOut }: TwoFactorSetupProps) {
  const [setup, setSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const post = async (url: string, body: object, onOk: (json: Record<string, unknown>) => void) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (res.status === 401) {
        onSignOut();
        return;
      }
      if (!res.ok) throw new Error(json.error || 'Action failed.');
      onOk(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const primary =
    'w-full py-2.5 text-sm font-semibold text-white bg-[#007F78] hover:bg-[#006660] rounded-md cursor-pointer disabled:opacity-60';

  return (
    <div className="bg-[#F4F9F6] min-h-[75vh] py-16 px-4">
      <div className="max-w-md mx-auto bg-white border border-[#DCE8E2] rounded-lg p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <ShieldCheck className="w-5 h-5 text-[#007F78]" aria-hidden="true" />
          <h1 className="font-serif text-2xl text-[#153B3A]">
            {recoveryCodes ? 'Save Your Recovery Codes' : 'Set Up Two-Factor Authentication'}
          </h1>
          <p className="text-sm text-[#536765] leading-relaxed">
            {recoveryCodes
              ? 'If you lose your phone, each code signs you in once. Keep them on paper or in a password manager. They are not shown again.'
              : `Every staff account needs a second step at sign-in. You need an authenticator app such as Google Authenticator on your phone. Account: ${email}`}
          </p>
        </div>

        {recoveryCodes ? (
          <>
            <ul className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2 p-4 bg-[#F4F9F6] border border-[#DCE8E2] rounded-md font-mono text-sm text-[#153B3A] select-all">
              {recoveryCodes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <button type="button" onClick={onDone} className={primary}>
              I Have Saved These Codes
            </button>
          </>
        ) : !setup ? (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              post('/api/auth/totp/setup', {}, (json) =>
                setSetup({ secret: String(json.secret), qrSvg: String(json.qrSvg) }),
              )
            }
            className={primary}
          >
            {busy ? 'Preparing...' : 'Start'}
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              post('/api/auth/totp/confirm', { code: code.trim() }, (json) => setRecoveryCodes(json.recoveryCodes as string[]));
            }}
            className="space-y-4"
          >
            <p className="text-sm text-[#153B3A]">1. Scan this QR code with the app, or type the key by hand.</p>
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(setup.qrSvg)}`}
              alt="QR code for the authenticator app"
              className="w-44 h-44 mx-auto"
            />
            <div className="p-2 bg-[#F4F9F6] border border-[#DCE8E2] rounded font-mono text-xs break-all select-all">
              {setup.secret}
            </div>
            <div>
              <label htmlFor="setup-totp" className="block text-sm text-[#153B3A] mb-1">
                2. Enter the 6-digit code the app shows.
              </label>
              <input
                id="setup-totp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-base font-mono tracking-widest border border-[#DCE8E2] rounded-md"
              />
            </div>
            <button type="submit" disabled={busy} className={primary}>
              {busy ? 'Checking...' : 'Turn On'}
            </button>
          </form>
        )}

        {error && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
            {error}
          </div>
        )}
        {!recoveryCodes && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full text-center text-xs text-[#007F78] hover:underline cursor-pointer"
          >
            Sign out
          </button>
        )}
      </div>
    </div>
  );
}
