// Scheduled cloud run of the Provident rate sheet pickup (Render cron job).
// Cron runs every 30 minutes, 14:00–22:30 UTC, Mon–Fri; this script only works at Alan's check times in Mountain Time,
// so the schedule stays right through daylight saving changes. FORCE=1 runs it at any time (manual trigger).
// SharePoint is the store: files go to `Lender rate sheets/Provident/<date>/`, and only the newest sheet is kept.
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickupRates, stamp, TIME_ZONE } from './provident.mjs';
import { createDriveClient, graphSettings } from './sharepoint.mjs';

export const CHECK_TIMES = Object.freeze(['0800', '0930', '1300', '1500']); // Mountain Time, weekdays
const GRACE_MINUTES = 10;
export const BASE = 'Lender rate sheets/Provident';
const STATE_FILE = `${BASE}/pickup-state.json`;

/** True when `now` is a weekday within a few minutes after one of the check times (Mountain Time). */
export function isCheckTime(now) {
  const day = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, weekday: 'short' }).format(now);
  if (day === 'Sat' || day === 'Sun') return false;
  const { hhmm } = stamp(now);
  const minutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(2));
  return CHECK_TIMES.some((t) => { const d = minutes(hhmm) - minutes(t); return d >= 0 && d < GRACE_MINUTES; });
}

export async function runCloudPickup({ drive, now = new Date(), force = false, startPost, fetchImpl = fetch, log = console.log } = {}) {
  if (!force && !isCheckTime(now)) { log('Not a check time; nothing to do.'); return { status: 'skipped' }; }
  const saved = await drive.download(STATE_FILE);
  const lastPost = saved ? JSON.parse(saved.toString('utf8')).lastPost : undefined;
  const root = await mkdtemp(join(tmpdir(), 'provident-'));
  try {
    const r = await pickupRates({ root, fetchImpl, now, lastPost, startPost });
    if (r.status === 'unchanged') { log(`No new Provident sheet (latest is post ${r.post}).`); return r; }
    const day = stamp(now).day;
    const keep = new Set();
    for (const f of r.files) {
      await drive.upload(`${BASE}/${day}/${f.name}`, await readFile(join(r.folder, f.name)));
      keep.add(f.name);
    }
    const manifest = `Provident_post${r.post}_manifest.json`;
    await drive.upload(`${BASE}/${day}/${manifest}`, await readFile(join(r.folder, manifest)));
    keep.add(manifest);
    await drive.upload(STATE_FILE, Buffer.from(JSON.stringify({ lastPost: r.post, savedAt: now.toISOString(), folder: day }, null, 2)));
    // Remove older sheets only after the new set and the marker are saved.
    const removed = [];
    for (const entry of await drive.list(BASE)) {
      if (!entry.isFolder || !/^\d{4}-\d\d-\d\d$/.test(entry.name)) continue; // leaves Adjustments alone
      if (entry.name !== day) { await drive.remove(`${BASE}/${entry.name}`); removed.push(`${entry.name}/`); continue; }
      for (const f of await drive.list(`${BASE}/${day}`)) {
        if (!f.isFolder && !keep.has(f.name)) { await drive.remove(`${BASE}/${day}/${f.name}`); removed.push(`${day}/${f.name}`); }
      }
    }
    log(`Saved Provident post ${r.post} to SharePoint (${r.files.length} files).${removed.length ? ` Removed older: ${removed.join(', ')}` : ''}`);
    return { ...r, removed };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const drive = (() => { try { return createDriveClient(graphSettings()); } catch (e) { console.error(e.message); process.exit(1); } })();
  const startPost = process.env.START_POST ? Number(process.env.START_POST) : undefined;
  runCloudPickup({ drive, force: process.env.FORCE === '1', startPost })
    .catch((e) => { console.error(e.message); process.exitCode = 1; });
}
