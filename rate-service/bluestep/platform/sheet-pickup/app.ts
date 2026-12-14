// Summit SheetPickup (scheduled formula, every 15 minutes, Organization record).
// Fetches AmWest and Provident, reads and checks each sheet with the tested readers (lib/pickup-core, tested in
// summit-website/rate-service/bluestep/pickup-core.test.mjs) and adds one Rate Sheet entry per new sheet:
// Draft when it passed every check, Failed check otherwise. Nothing is priced until an approver approves it.
import { pickupAll } from './lib/pickup-core';

function toUint8(javaBytes: any): Uint8Array {
  const n = javaBytes ? javaBytes.length : 0, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = javaBytes[i] & 255;
  return out;
}

// The pickup's network call. FetchedResource.code() is 0 on success, else the HTTP status.
function http(url: string, opts: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  let res: any;
  try {
    res = B.net.fetch(url, { method: opts.method ?? 'GET', headers: opts.headers ?? {}, body: opts.body, followRedirects: true,
    enableErrorStream: true, connectionTimeout: 15000, readTimeout: 90000 });
  } catch (e) {
    // A timeout or DNS failure is answered like a server error, so one lender's outage doesn't stop the other.
    console.warn(`SheetPickup: ${opts.method ?? 'GET'} ${url.split('?')[0]} failed: ${String(e)}`);
    return { status: 599, bytes: new Uint8Array(0), header: () => null };
  }
  const code = res.code();
  const bytes = toUint8(B.io.toByteArray(res));
  const isPdf = bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  // Response headers are not read here, so the content type comes from the bytes and Last-Modified is unknown
  // (the pickup then compares the file's fingerprint instead).
  return { status: code === 0 ? 200 : code, bytes, header: (name: string) => (name.toLowerCase() === 'content-type' ? (isPdf ? 'application/pdf' : '') : null) };
}

try {
  const paused = settings.fields.pickupPaused.opt().orElse(false) === true;
  const rawState = settings.fields.pickupState.opt().orElse('');
  let state: any = {};
  try { state = rawState ? JSON.parse(rawState) : {}; } catch (e) {
    // Never overwrite a damaged state: it holds Provident's last post number, which a person has to restore.
    throw new Error('Pickup state is not valid JSON. Fix it in Integration Settings; nothing was fetched or saved.');
  }
  const now = new Date();
  const run = pickupAll({ http, state, now, paused });
  if (!run.outcomes.paused) {
    for (const key of ['amwest', 'provident']) {
      const o = run.outcomes[key];
      console.log(`SheetPickup ${key}: ${o.status}${o.problems && o.problems.length ? ' - ' + o.problems.join(' | ') : ''}`);
      for (const r of o.results ?? []) {
        const e = sheets.newEntry();
        if (!e.fields.lender.setByName(r.lender)) console.error(`SheetPickup: no lender option named ${r.lender}`);
        if (!e.fields.status.setByName(r.problems.length ? 'Failed check' : 'Draft')) console.error('SheetPickup: Rate Sheet status option missing');
        e.fields.states.val(r.states.join(','));
        e.fields.sourceTime.val(r.sourceTime);
        e.fields.fetchedAt.val(now.toISOString());
        e.fields.source.val(r.source);
        e.fields.rawSha256.val(r.rawSha256);
        e.fields.sheetJson.val(r.sheet ? JSON.stringify(r.sheet) : '');
        e.fields.checks.val(r.problems.length ? 'Failed' : 'Reader and sheet checks passed.');
        e.fields.problems.val(r.problems.join('\n'));
      }
      // A failed Provident post adds no entries (all-or-nothing); its problems are in the log and the next run retries.
    }
    // lastRun is shown to staff in Integration Settings, because scheduled runs may leave no log.
    const lastRun = { at: now.toISOString(), amwest: run.outcomes.amwest?.status, provident: run.outcomes.provident?.status,
      problems: [].concat(run.outcomes.amwest?.problems ?? [], run.outcomes.provident?.problems ?? []) };
    settings.fields.pickupState.val(JSON.stringify({ ...run.state, lastRun }));
  }
} catch (e) {
  console.error(`SheetPickup failed: ${String(e)}`);
  B.io.printStackTrace(e);
}
