// Rate sheet intake: one pass checks the rate sheet mailbox (when it is set up) and every lender's source,
// saves new sheets that pass their checks, and keeps only the newest sheet per lender.
// A lender that fails is reported and left out; the others still save.
// With SUMMIT_SHEET_STORE set, a new sheet is also read into a draft there. A person still publishes every sheet;
// a new sheet that can't be read suspends that lender, so an outdated price is never quoted.
//
//   node src/intake/run-intake.mjs once    one pass now
//   node src/intake/run-intake.mjs loop    a pass every 5 minutes, weekdays 6:00–18:00 Mountain Time
//
// Settings (host environment): DATA_DIR (default rate-service/var/sheets), PROVIDENT_START_POST (first run only),
// and the mailbox settings in mailbox.mjs (optional until the Microsoft app exists).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickupAmwest, matchAmwestEmail } from './amwest.mjs';
import { pickupRates, stamp, TIME_ZONE } from './provident.mjs';
import { createMailClient, mailSettings } from './mailbox.mjs';
import { loadSavedSheets } from './load-drafts.mjs';
import { suspendLender, updateStore } from '../sheet-store.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DATA_DIR = join(HERE, '..', '..', 'var', 'sheets');
export const LOOP_EVERY_MS = 5 * 60_000;
const FIRST_MAIL_LOOKBACK_MS = 24 * 3600_000;

/** Recognizes lender emails. Each returns what the email announces, or null. */
export const EMAIL_MATCHERS = Object.freeze({
  amwest: (post) => { const day = matchAmwestEmail({ subject: post.subject, body: post.text }); return day ? { day } : null; },
});

async function readJson(path) { try { return JSON.parse(await readFile(path, 'utf8')); } catch { return null; } }

/** Weekday, 6:00 to 18:00 Mountain Time. */
export function inBusinessHours(now) {
  const day = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, weekday: 'short' }).format(now);
  if (day === 'Sat' || day === 'Sun') return false;
  const h = Number(stamp(now).hhmm.slice(0, 2));
  return h >= 6 && h < 18;
}

/**
 * One intake pass. Returns { lenders: { <id>: { status, ... } }, mail: { checked, posts, matched } }.
 * Never throws for a single lender's failure: that lender gets status 'failed' with the problems.
 */
export async function runIntake({ dataDir = DEFAULT_DATA_DIR, now = new Date(), fetchImpl = fetch, mail = null, providentStartPost, sheetStore = null, log = () => {} } = {}) {
  await mkdir(dataDir, { recursive: true });
  const statePath = join(dataDir, 'intake-state.json');
  const state = (await readJson(statePath)) ?? { mailSince: null, announced: {} };
  const result = { at: now.toISOString(), mail: { checked: false, posts: 0, matched: [] }, lenders: {} };

  if (mail) {
    const since = state.mailSince ?? new Date(now.getTime() - FIRST_MAIL_LOOKBACK_MS).toISOString();
    try {
      const posts = await mail.newPosts(since);
      result.mail = { checked: true, posts: posts.length, matched: [] };
      for (const post of posts) {
        for (const [lender, match] of Object.entries(EMAIL_MATCHERS)) {
          const found = match(post);
          if (!found) continue;
          state.announced[lender] = { ...found, receivedAt: post.receivedAt };
          result.mail.matched.push({ lender, ...found, receivedAt: post.receivedAt });
        }
        if (!state.mailSince || Date.parse(post.receivedAt) > Date.parse(state.mailSince)) state.mailSince = post.receivedAt;
      }
      if (!state.mailSince) state.mailSince = since;
    } catch (e) {
      result.mail = { checked: false, error: e.message };
    }
  }

  const sources = {
    amwest: () => pickupAmwest({ root: join(dataDir, 'amwest'), fetchImpl, now }),
    provident: () => pickupRates({ root: join(dataDir, 'provident'), fetchImpl, now, startPost: providentStartPost }),
  };
  for (const [lender, pickup] of Object.entries(sources)) {
    try {
      result.lenders[lender] = await pickup();
    } catch (e) {
      result.lenders[lender] = { status: 'failed', problems: e.problems ?? [e.message] };
      // `problems` means the lender posted something new that failed its checks, so the approved sheet may be out of date.
      if (sheetStore && e.problems) updateStore(sheetStore, (s) => (s.lenders[lender]?.suspended ? s : suspendLender(s, lender, { reason: `New sheet failed its checks: ${e.problems[0]}`, now, actor: 'intake' })));
    }
    // An email announced a sheet for a day we still can't download: flag it so the quote tool can leave the lender out.
    const ann = state.announced[lender];
    const r = result.lenders[lender];
    if (sheetStore && r.status === 'new') r.drafts = loadSavedSheets({ dataDir, storeFile: sheetStore, lenders: [lender], now, suspendOnFailure: true, actor: 'intake' })[lender];
    if (ann?.day && r.status === 'not-posted' && r.day === ann.day) r.warning = `Email announced the ${ann.day} sheet but it is not downloadable yet`;
    log(`${lender}: ${r.status}${r.problems ? ` — ${r.problems.join('; ')}` : ''}${r.warning ? ` (${r.warning})` : ''}${r.drafts ? `; drafts: ${r.drafts.map((d) => `${d.state} ${d.status}${d.error ? ` (${d.error})` : ''}`).join(', ')}` : ''}`);
  }

  state.lastRun = { at: result.at, lenders: Object.fromEntries(Object.entries(result.lenders).map(([k, v]) => [k, v.status])) };
  await writeFile(statePath, JSON.stringify(state, null, 2));
  return result;
}

/** Runs a pass every LOOP_EVERY_MS during business hours. Passes never overlap. Returns a stop function. */
export function startIntakeLoop(options = {}, { everyMs = LOOP_EVERY_MS, clock = () => new Date() } = {}) {
  let running = false;
  const tick = async () => {
    const now = clock();
    if (running || !inBusinessHours(now)) return;
    running = true;
    try { await runIntake({ ...options, now }); } catch (e) { (options.log ?? console.error)(`Intake pass failed: ${e.message}`); } finally { running = false; }
  };
  const timer = setInterval(tick, everyMs);
  tick();
  return () => clearInterval(timer);
}

export function settingsFromEnv(env = process.env) {
  const ms = mailSettings(env);
  return {
    dataDir: env.DATA_DIR || DEFAULT_DATA_DIR,
    sheetStore: env.SUMMIT_SHEET_STORE || null,
    providentStartPost: env.PROVIDENT_START_POST ? Number(env.PROVIDENT_START_POST) : undefined,
    mail: ms ? createMailClient(ms) : null,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const cmd = process.argv[2] ?? 'once';
  const options = { ...settingsFromEnv(), log: (line) => console.log(`${new Date().toISOString()} ${line}`) };
  if (!options.mail) console.log('Rate sheet mailbox not set up yet; checking lender sources only.');
  if (cmd === 'loop') startIntakeLoop(options);
  else runIntake(options).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
