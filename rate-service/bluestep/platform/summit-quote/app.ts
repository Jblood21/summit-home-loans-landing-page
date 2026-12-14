// Summit Quote endpoint: POST /b/summit-quote with the visitor's loan details (JSON), answers publicQuote() JSON.
// Reads only the Pricing Snapshot that the PricingSnapshot formula builds. Rules: lib/snapshot (tested in
// summit-website/rate-service/bluestep/snapshot.test.mjs). lib/ is pushed from rate-service/bluestep/ts/.
import { answerQuote, answerOff, OFF } from './lib/snapshot';
import { corsHeaders } from './lib/cors';

// Off until the lender parity check and the Reg Z review pass (Alan's decisions list). Turning it on is a code change and a publish.
const LIVE_QUOTES = false;
const SUMMIT_UNIT = '111111___142185';

let cors: Record<string, string> = {};
function sendJson(status: number, body: unknown): void {
  B.net.response.status(status).contentType('application/json; charset=UTF-8');
  B.net.response.header('Cache-Control', 'no-store');
  B.net.response.header('X-Robots-Tag', 'noindex, nofollow');
  for (const [k, v] of Object.entries(cors)) B.net.response.header(k, v);
  B.net.response.out(body === null ? '' : JSON.stringify(body));
}

try {
  try { org.currentUnit(SUMMIT_UNIT); } catch (e) { console.warn('Summit Quote: could not pin the unit; using the session unit.'); }
  // One pass over the Organization record: the allowed website origins and the snapshot.
  let allowed = '';
  let snapJson = '';
  org.forEach((rec) => {
    if (!allowed) { try { allowed = String(JSON.parse(rec.forms.settings.fields.hlConfig.opt().orElse('{}')).allowedOrigins || ''); } catch (e) { allowed = ''; } }
    if (LIVE_QUOTES && !snapJson) snapJson = rec.forms.pricing.fields.snapshotJson.opt().orElse('');
  });
  cors = corsHeaders(String(B.net.request.optHeader('Origin').orElse('')), allowed);
  const method = B.net.request.method();
  if (method === 'OPTIONS') {
    sendJson(204, null);
  } else if (method !== 'POST') {
    sendJson(405, { error: 'Use POST.' });
  } else {
    let request: unknown = null;
    try { request = JSON.parse(B.net.request.content()); } catch (e) { request = null; }
    if (!LIVE_QUOTES) {
      const [status, body] = answerOff(request);
      sendJson(status, body);
    } else if (!snapJson) {
      sendJson(200, OFF);
    } else {
      const [status, body] = answerQuote(JSON.parse(snapJson), request, new Date());
      sendJson(status, body);
    }
  }
} catch (e) {
  // Never a path, a lender name or an input value in the answer.
  console.error(`Summit Quote failed: ${String(e)}`);
  sendJson(503, OFF);
}
