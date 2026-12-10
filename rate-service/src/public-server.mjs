// Public quote endpoint, separate from the pricing admin: one route, no admin pages, no static files.
// Local only for now. It binds to 127.0.0.1, answers local addresses only, and stays off until SUMMIT_ENABLE_LIVE=1.
//
//   POST /api/live-quote   loan details in, publicQuote() out
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FALLBACK_MESSAGE, INPUT_MESSAGE } from './pricing.mjs';
import { loadFacts } from './lender-facts.mjs';
import { loadStore } from './sheet-store.mjs';
import { PUBLIC_FIELDS, publicQuote, quoteFromStore } from './live-quote.mjs';

const MAX_BODY = 2500;
const inVar = (name) => fileURLToPath(new URL(`../var/${name}`, import.meta.url)); // git-ignored
const off = { status: 'unavailable', reason: 'call-summit', message: FALLBACK_MESSAGE, options: [] };
const check = { status: 'unavailable', reason: 'check-details', message: INPUT_MESSAGE, options: [] };

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return null; }
}

export function createPublicApp({ storeFile, factsFile, enableLive = false, now = () => new Date() }) {
  const server = createServer(async (req, res) => {
    const send = (status, data) => {
      if (res.headersSent) return;
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow',
        'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'" });
      res.end(JSON.stringify(data));
    };
    try {
      if (!/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(req.headers.host ?? '')) return send(421, { error: 'Not available at this address.' });
      if (req.url !== '/api/live-quote') return send(404, { error: 'Not found.' });
      if (req.method !== 'POST') return send(405, { error: 'Use POST.' });
      if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return send(415, { error: 'Use application/json.' });
      const request = await readBody(req);
      // Anything beyond loan details (a name, an email) is refused, not ignored.
      if (!request || typeof request !== 'object' || Array.isArray(request) || Object.keys(request).some((k) => !PUBLIC_FIELDS.includes(k))) return send(400, check);
      if (!enableLive) return send(200, off);
      return send(200, publicQuote(quoteFromStore({ store: loadStore(storeFile), facts: loadFacts(factsFile), request, now: now() }), request));
    } catch {
      return send(503, off); // never a path, a lender name or an input value
    }
  });
  server.requestTimeout = 10_000;
  server.headersTimeout = 8_000;
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.SUMMIT_PUBLIC_PORT || 4179);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('Choose a valid local port.');
  const enableLive = process.env.SUMMIT_ENABLE_LIVE === '1';
  createPublicApp({ storeFile: process.env.SUMMIT_SHEET_STORE || inVar('lender-sheets.json'), factsFile: process.env.SUMMIT_LENDER_FACTS || inVar('lender-facts.json'), enableLive })
    .listen(port, '127.0.0.1', () => console.log(`Summit public quote endpoint (${enableLive ? 'live pricing on' : 'live pricing off'}): http://127.0.0.1:${port}/api/live-quote`));
}
