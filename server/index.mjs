// Mints short-lived Wingspan account sessions for the Embedded SDK.
// The service-account API key stays on this server; the browser only ever sees the session token.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const apiKey = process.env.WINGSPAN_API_KEY;
const accountId = process.env.WINGSPAN_ACCOUNT_ID;
const apiBaseUrl = process.env.WINGSPAN_API_BASE_URL ?? 'https://stagingapi.wingspan.app';
const port = 4000;

if (!apiKey || !accountId) {
  console.error('Set WINGSPAN_API_KEY and WINGSPAN_ACCOUNT_ID (e.g. in .env.local).');
  process.exit(1);
}

async function mintSession() {
  const r = await fetch(`${apiBaseUrl}/v3/platform/accounts/${accountId}/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'X-Wingspan-Account': accountId,
      'Idempotency-Key': randomUUID(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  if (!r.ok) {
    // Problem+json from Wingspan; safe to log (no token in error bodies).
    throw new Error(`Wingspan ${r.status}: ${await r.text()}`);
  }
  const { token } = await r.json();
  console.log(token)
  if (!token) throw new Error('Wingspan session response did not include a token');
  return token;
}

createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/api/wingspan-session') {
    res.writeHead(404).end();
    return;
  }
  try {
    const token = await mintSession();
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ token }));
  } catch (e) {
    console.error('[wingspan-session]', e instanceof Error ? e.message : e);
    res.writeHead(502, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'Could not create Wingspan session' }));
  }
}).listen(port, () => console.log(`Wingspan session server on http://localhost:${port}`));
