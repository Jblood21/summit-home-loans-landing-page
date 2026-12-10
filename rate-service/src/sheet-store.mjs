// Multi-lender sheet store (design §7.1, §7.3). One draft and one published sheet per lender and state.
// Pure functions return a new state; loadStore/saveStore persist it. The sheet screen in server.mjs and the public quote
// server read the same file.
// Publishing is manual and typed (PUBLISH), needs live mode, and never runs automatically.
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, chmodSync, openSync, closeSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { validateLenderSheet, sheetId } from './lender-sheet.mjs';
import { timestamp } from './quote.mjs';
import { AUTO_PUBLISH, PUBLISH_MODE } from './pricing-config.mjs';

export const STORE_VERSION = 2; // 2: sheets are kept per lender and state
const MIN_PARITY_REF = 6;

export class StoreError extends Error {
  constructor(message, code, details = []) { super(message); this.code = code; this.details = details; }
}

export const createStore = () => ({ version: STORE_VERSION, paused: false, lenders: {}, history: [] });

const clockOf = (now) => {
  const ms = now instanceof Date ? now.getTime() : timestamp(now);
  if (!Number.isFinite(ms)) throw new StoreError('Invalid time.', 'invalid-time');
  return ms;
};
const lenderOf = (state, id) => (Object.hasOwn(state.lenders, id) ? state.lenders[id] : { suspended: false, states: {} });
// newestSeen: latest effective time of any sheet received. Discarding a newer draft never brings an outdated sheet back.
const emptySlot = () => ({ draft: null, published: null, publishedId: null, newestSeen: null });
const slotOf = (lender, usState) => lender?.states?.[usState] ?? emptySlot();

/** Draft and published sheet for one lender and state. */
export const getSlot = (state, lenderId, usState) => slotOf(lenderOf(state, lenderId), usState);

/**
 * Validates and saves a draft for the sheet's lender, in every state the sheet lists. Hard errors throw; warnings stay on the draft.
 * A sheet that is already the draft or the published version changes nothing.
 */
export function saveDraft(state, sheet, { now = new Date(), actor = 'operator' } = {}) {
  const next = structuredClone(state), at = clockOf(now);
  const lenderId = sheet?.lenderId;
  const result = validateLenderSheet(sheet, { now: new Date(at) });
  if (!result.ok) throw new StoreError('The sheet failed validation and was not saved.', 'invalid-sheet', result.errors);
  const lender = lenderOf(next, lenderId), id = sheetId(sheet), all = new Map();
  let saved = false;
  for (const usState of sheet.states) {
    const slot = slotOf(lender, usState);
    const { warnings } = validateLenderSheet(sheet, { now: new Date(at), previous: slot.published });
    for (const w of warnings) all.set(w.id, w);
    if (slot.draft?.sheetId === id || slot.publishedId === id) continue;
    slot.draft = { sheet: structuredClone(sheet), sheetId: id, warnings, savedAt: new Date(at).toISOString() };
    if (!slot.newestSeen || timestamp(sheet.effectiveAt) > timestamp(slot.newestSeen)) slot.newestSeen = sheet.effectiveAt;
    lender.states[usState] = slot;
    next.history.push({ event: 'draft-saved', lenderId, state: usState, sheetId: id, at: new Date(at).toISOString(), actor, warnings: warnings.map((w) => w.id) });
    saved = true;
  }
  if (saved) next.lenders[lenderId] = lender;
  return { state: next, saved, warnings: [...all.values()] };
}

/** Removes a draft without touching the published sheet. */
export function discardDraft(state, lenderId, usState, { approval, now = new Date(), actor = 'operator' } = {}) {
  if (approval !== 'DISCARD') throw new StoreError('Confirm DISCARD.', 'approval');
  const next = structuredClone(state), at = clockOf(now), slot = getSlot(next, lenderId, usState);
  if (!slot.draft) throw new StoreError('No draft for this lender and state.', 'no-draft');
  next.history.push({ event: 'draft-discarded', lenderId, state: usState, sheetId: slot.draft.sheetId, at: new Date(at).toISOString(), actor });
  slot.draft = null;
  return next;
}

/**
 * Publishes one lender's draft for one state. Requires live mode, the typed word PUBLISH, every warning acknowledged,
 * a parity reference for the first sheet or an adapter change, a currently effective sheet, a new sheet id, and no older
 * sheet over a newer one. Pass `expectedId` to publish only the draft the person reviewed. Other lenders and states are untouched.
 */
export function publishDraft(state, lenderId, usState, { approval, expectedId, parityRef = '', acknowledged = [], now = new Date(), liveEnabled = false, actor = 'operator' } = {}) {
  if (PUBLISH_MODE !== 'manual' || AUTO_PUBLISH) throw new StoreError('Only manual publishing is supported.', 'publish-mode');
  if (!liveEnabled) throw new StoreError('Publishing is disabled in this staging instance. Save a draft.', 'live-disabled');
  if (approval !== 'PUBLISH') throw new StoreError('Confirm PUBLISH.', 'approval');
  const next = structuredClone(state), at = clockOf(now);
  const slot = getSlot(next, lenderId, usState);
  if (!slot.draft) throw new StoreError('No draft for this lender and state.', 'no-draft');
  if (expectedId !== undefined && expectedId !== slot.draft.sheetId) throw new StoreError('The draft changed after you opened it. Review it again.', 'draft-changed');
  const { sheet } = slot.draft;
  const result = validateLenderSheet(sheet, { now: new Date(at), previous: slot.published });
  if (!result.ok) throw new StoreError('The draft no longer passes validation.', 'invalid-sheet', result.errors);
  const open = result.warnings.filter((w) => !acknowledged.includes(w.id));
  if (open.length) throw new StoreError('Acknowledge every warning before publishing.', 'warnings', open);
  const prior = slot.published;
  const adapterChanged = !prior || prior.parser.adapter !== sheet.parser.adapter || prior.parser.version !== sheet.parser.version;
  if (adapterChanged && (typeof parityRef !== 'string' || parityRef.trim().length < MIN_PARITY_REF))
    throw new StoreError('Record the lender comparison before publishing.', 'parity');
  if (!(timestamp(sheet.effectiveAt) <= at && at < timestamp(sheet.expiresAt)))
    throw new StoreError('Only a currently effective sheet can be published.', 'not-effective');
  const id = sheetId(sheet);
  if (next.history.some((h) => h.event === 'published' && h.sheetId === id && h.state === usState))
    throw new StoreError('This sheet was already published; published versions are immutable.', 'duplicate');
  if (prior && timestamp(prior.effectiveAt) > timestamp(sheet.effectiveAt))
    throw new StoreError('An older sheet cannot replace a newer effective version.', 'older');
  slot.published = sheet;
  slot.publishedId = id;
  slot.draft = null;
  next.history.push({ event: 'published', lenderId, state: usState, sheetId: id, at: new Date(at).toISOString(), actor,
    effectiveAt: sheet.effectiveAt, expiresAt: sheet.expiresAt, rawSha256: sheet.rawSha256,
    parityRef: adapterChanged ? parityRef.trim() : null, acknowledged: result.warnings.map((w) => w.id) });
  return next;
}

/** Stops one lender from quoting (e.g. a reprice notice without a parsable sheet). */
export function suspendLender(state, lenderId, { reason, now = new Date(), actor = 'operator' } = {}) {
  if (typeof reason !== 'string' || !reason.trim()) throw new StoreError('Give a reason.', 'reason');
  const next = structuredClone(state), at = clockOf(now);
  const lender = lenderOf(next, lenderId);
  lender.suspended = true;
  next.lenders[lenderId] = lender;
  next.history.push({ event: 'suspended', lenderId, reason: reason.trim(), at: new Date(at).toISOString(), actor });
  return next;
}

export function resumeLender(state, lenderId, { approval, now = new Date(), actor = 'operator' } = {}) {
  if (approval !== 'RESUME') throw new StoreError('Confirm RESUME.', 'approval');
  const next = structuredClone(state), at = clockOf(now);
  if (!Object.hasOwn(next.lenders, lenderId)) throw new StoreError('Unknown lender.', 'unknown-lender');
  next.lenders[lenderId].suspended = false;
  next.history.push({ event: 'resumed', lenderId, at: new Date(at).toISOString(), actor });
  return next;
}

/** Global pause: no lender quotes until RESUME. */
export function setPaused(state, paused, { approval, now = new Date(), actor = 'operator' } = {}) {
  if (approval !== (paused ? 'PAUSE' : 'RESUME')) throw new StoreError(`Confirm ${paused ? 'PAUSE' : 'RESUME'}.`, 'approval');
  const next = structuredClone(state), at = clockOf(now);
  next.paused = paused;
  next.history.push({ event: paused ? 'paused' : 'unpaused', at: new Date(at).toISOString(), actor });
  return next;
}

/**
 * Why a lender's published sheet can or can't be quoted in a state at `now`:
 * 'usable', 'paused', 'suspended', 'none', 'not-current', or 'superseded' (the lender has sent a newer sheet that nobody has approved yet).
 */
export function slotStatus(state, lenderId, usState, now = new Date()) {
  const at = clockOf(now), lender = lenderOf(state, lenderId), { published, newestSeen } = slotOf(lender, usState);
  if (!published) return 'none';
  if (state.paused) return 'paused';
  if (lender.suspended) return 'suspended';
  if (!(timestamp(published.effectiveAt) <= at && at < timestamp(published.expiresAt))) return 'not-current';
  if (timestamp(newestSeen) > timestamp(published.effectiveAt) && timestamp(newestSeen) <= at) return 'superseded';
  return 'usable';
}

/** Published sheets usable at `now` for one state. Sorted by lender. */
export function usableSheets(state, usState, now = new Date()) {
  if (!state) return [];
  return Object.keys(state.lenders).sort().filter((id) => slotStatus(state, id, usState, now) === 'usable').map((id) => state.lenders[id].states[usState].published);
}

export function loadStore(file) {
  const path = resolve(file);
  if (!existsSync(path)) return createStore();
  const loaded = JSON.parse(readFileSync(path, 'utf8'));
  if (loaded?.version !== STORE_VERSION || typeof loaded.paused !== 'boolean' || !loaded.lenders || typeof loaded.lenders !== 'object' || !Array.isArray(loaded.history))
    throw new StoreError('Invalid sheet store.', 'invalid-store');
  return loaded;
}

/** Atomic write, owner-only permissions (same pattern as server.mjs). */
export function saveStore(file, state) {
  const at = resolve(file), dir = dirname(at);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const temp = join(dir, '.write-' + randomUUID());
  writeFileSync(temp, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600, flag: 'wx' });
  renameSync(temp, at);
  chmodSync(at, 0o600);
}

const LOCK_STALE_MS = 10_000;
/** Reads, changes and saves the store while holding a lock file, so the intake and the sheet screen can't overwrite each other. */
export function updateStore(file, change) {
  const lock = resolve(file) + '.lock';
  mkdirSync(dirname(lock), { recursive: true, mode: 0o700 });
  let fd = null;
  for (let tries = 0; fd === null; tries++) {
    try { fd = openSync(lock, 'wx', 0o600); } catch (e) {
      if (e.code !== 'EEXIST' && e.code !== 'EPERM') throw e;
      try { if (Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS) { rmSync(lock, { force: true }); continue; } } catch { /* released meanwhile */ }
      if (tries > 40) throw new StoreError('The sheet store is busy. Try again.', 'busy');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  try {
    const before = loadStore(file), next = change(before);
    if (next !== before) saveStore(file, next);
    return next;
  } finally { closeSync(fd); rmSync(lock, { force: true }); }
}
