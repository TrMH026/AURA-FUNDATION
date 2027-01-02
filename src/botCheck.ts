const encoder = new TextEncoder();

/** Finds the number the server asks for. About a second of work per form, which makes mass posting expensive. */
async function solve(token: string, bits: number): Promise<number> {
  const limit = 2 ** (32 - bits);
  for (let start = 0; ; start += 256) {
    const hashes = await Promise.all(
      Array.from({ length: 256 }, (_, i) => crypto.subtle.digest('SHA-256', encoder.encode(`${token}:${start + i}`))),
    );
    const hit = hashes.findIndex((hash) => new DataView(hash).getUint32(0) < limit);
    if (hit >= 0) return start + hit;
  }
}

/** fetch() for the public forms and sign-in: proves to the server that this is not a cheap script. */
export async function botCheckFetch(url: string, init: RequestInit, send: typeof fetch = fetch): Promise<Response> {
  const res = await send(new URL('/api/bot-check', new URL(url, globalThis.location?.href)));
  if (!res.ok) return res; // same { error } shape as the forms use
  const { token, bits } = (await res.json()) as { token: string; bits: number };
  const headers = new Headers(init.headers);
  headers.set('X-Bot-Check', `${token}:${await solve(token, bits)}`);
  return send(url, { ...init, headers });
}
