// Summit Lead (endpoint /b/summit-lead). The website's forms post here; each lead goes straight to HighLevel through
// the site's tested lead handler (lib/lead/lead-handler, a copy of summit-website/server/lead-handler.mjs; tests in
// rate-service/bluestep/test-port/lead-handler.test.mjs and lead-intake.test.mjs). Nothing is stored in BlueStep:
// BlueStep saves records only for signed-in callers, and website visitors are not signed in.
// Lead collection approved by Alan, 2026-12-10.
import { handleLead } from './lib/lead/lead-handler';
import { leadSettings, corsHeaders } from './lib/lead/lead-intake';
import { ShimResponse } from './lib/web-shim';

const LEADS_ENABLED = true;
const SUMMIT_UNIT = '111111___142185';

// HighLevel and Turnstile calls. Logs never include the token or the lead.
function fetchVia(url: string, init: { method?: string; headers?: Record<string, string>; body?: any } = {}) {
  const req = B.net.httpRequester(url);
  req.method(init.method ?? 'GET');
  for (const [k, v] of Object.entries(init.headers ?? {})) req.setHeader(k, String(v));
  if (init.body != null) {
    if (typeof init.body !== 'string') req.setHeader('Content-Type', 'application/x-www-form-urlencoded');
    req.setContent(String(init.body));
  }
  req.doRequest();
  const code = req.responseCode();
  // After an error answer the body may not be readable; the handler then sees the status with an empty body.
  let text = '';
  try { text = String(req.getContent('UTF-8') || ''); } catch (e) { text = ''; }
  return new ShimResponse(text, { status: code === null ? 0 : Number(code) });
}

let answered = false;
function send(status: number, text: string, headers: Record<string, string>) {
  if (answered) return;
  answered = true;
  B.net.response.status(status).contentType('application/json; charset=UTF-8');
  B.net.response.header('Cache-Control', 'no-store');
  B.net.response.header('X-Robots-Tag', 'noindex, nofollow');
  for (const [k, v] of Object.entries(headers)) B.net.response.header(k, v);
  B.net.response.out(text);
}

try {
  try { org.currentUnit(SUMMIT_UNIT); } catch (e) { console.warn(`SummitLead: could not pin the unit: ${String(e)}`); }
  let s: any = null;
  org.forEach((rec) => {
    if (s) return;
    const f = rec.forms.settings.fields;
    s = leadSettings({
      hlConfig: String(f.hlConfig.opt().orElse('')), token: String(f.hlToken.opt().orElse('')), locationId: String(f.hlLocationId.opt().orElse('')),
      turnstileSecret: String(f.turnstileSecret.opt().orElse('')), enabled: LEADS_ENABLED,
    });
  });
  if (!s) s = leadSettings({ enabled: false });
  const origin = String(B.net.request.optHeader('Origin').orElse(''));
  const cors = corsHeaders(origin, s.ALLOWED_ORIGINS);
  if (B.net.request.method() === 'OPTIONS') {
    send(204, '', cors);
  } else {
    const request = {
      method: B.net.request.method(),
      headers: { get: (n: string) => B.net.request.optHeader(n).map((v) => String(v)).orElse(null) },
      text: () => String(B.net.request.content() || ''),
    };
    // The BlueStep copy of the handler runs in order (port.mjs), so the answer is ready when it returns.
    const res = handleLead(request, s, { fetch: fetchVia, ip: String(B.net.request.remoteIp() || '') });
    const extra: Record<string, string> = {};
    for (const h of ['retry-after', 'allow']) { const v = res.headers.get(h); if (v) extra[h] = v; }
    send(res.status, res.text(), { ...cors, ...extra });
  }
} catch (e) {
  console.error(`SummitLead failed: ${String(e)}`);
  send(503, '{"ok":false,"code":"disabled"}', {});
}
