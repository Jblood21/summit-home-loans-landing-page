// Multi-lender sheet store (design §7.1, §7.3). One draft and one published sheet per lender.
// Pure functions return a new state; loadStore/saveStore persist it. Not wired to server.mjs in Phase 1.
// Publishing is manual and typed (PUBLISH), needs live mode, and never runs automatically.
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { validateLenderSheet, sheetId } from './lender-sheet.mjs';
import { timestamp } from './quote.mjs';
import { AUTO_PUBLISH, PUBLISH_MODE } from './pricing-config.mjs';

export const STORE_VERSION = 1;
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
const lenderOf = (state, id) => state.lenders[id] ?? { draft: null, published: null, suspended: false };

/** Validates and saves a draft for the sheet's lender. Hard errors throw; soft warnings are kept on the draft. */
export function saveDraft(state, sheet, { now = new Date(), actor = 'operator' } = {}) {
  const next = structuredClone(state), at = clockOf(now);
  const lenderId = sheet?.lenderId;
  const previous = typeof lenderId === 'string' ? next.lenders[lenderId]?.published ?? null : null;
  const result = validateLenderSheet(sheet, { now: new Date(at), previous });
  if (!result.ok) throw new StoreError('The sheet failed validation and was not saved.', 'invalid-sheet', result.errors);
  const lender = lenderOf(next, lenderId);
  lender.draft = { sheet: structuredClone(sheet), sheetId: sheetId(sheet), warnings: result.warnings, savedAt: new Date(at).toISOString() };
  next.lenders[lenderId] = lender;
  next.history.push({ event: 'draft-saved', lenderId, sheetId: lender.draft.sheetId, at: new Date(at).toISOString(), actor, warnings: result.warnings.map((w) => w.id) });
  return { state: next, warnings: result.warnings };
}

/**
 * Publishes one lender's draft. Requires live mode, the typed word PUBLISH, every warning acknowledged,
 * a parity reference for the lender's first sheet or an adapter change, a currently effective sheet,
 * a new sheet id, and no older sheet over a newer one. Other lenders are untouched.
 */
export function publishDraft(state, lenderId, { approval, parityRef = '', acknowledged = [], now = new Date(), liveEnabled = false, actor = 'operator' } = {}) {
  if (PUBLISH_MODE !== 'manual' || AUTO_PUBLISH) throw new StoreError('Only manual publishing is supported.', 'publish-mode');
  if (!liveEnabled) throw new StoreError('Publishing is disabled in this staging instance. Save a draft.', 'live-disabled');
  if (approval !== 'PUBLISH') throw new StoreError('Confirm PUBLISH.', 'approval');
  const next = structuredClone(state), at = clockOf(now);
  const lender = next.lenders[lenderId];
  if (!lender?.draft) throw new StoreError('No draft for this lender.', 'no-draft');
  const { sheet } = lender.draft;
  const result = validateLenderSheet(sheet, { now: new Date(at), previous: lender.published });
  if (!result.ok) throw new StoreError('The draft no longer passes validation.', 'invalid-sheet', result.errors);
  const open = result.warnings.filter((w) => !acknowledged.includes(w.id));
  if (open.length) throw new StoreError('Acknowledge every warning before publishing.', 'warnings', open);
  const prior = lender.published;
  const adapterChanged = !prior || prior.parser.adapter !== sheet.parser.adapter || prior.parser.version !== sheet.parser.version;
  if (adapterChanged && (typeof parityRef !== 'string' || parityRef.trim().length < MIN_PARITY_REF))
    throw new StoreError('Record the lender comparison before publishing.', 'parity');
  if (!(timestamp(sheet.effectiveAt) <= at && at < timestamp(sheet.expiresAt)))
    throw new StoreError('Only a currently effective sheet can be published.', 'not-effective');
  const id = sheetId(sheet);
  if (next.history.some((h) => h.event === 'published' && h.sheetId === id))
    throw new StoreError('This sheet was already published; published versions are immutable.', 'duplicate');
  if (prior && timestamp(prior.effectiveAt) > timestamp(sheet.effectiveAt))
    throw new StoreError('An older sheet cannot replace a newer effective version.', 'older');
  lender.published = sheet;
  lender.publishedId = id;
  lender.draft = null;
  next.history.push({ event: 'published', lenderId, sheetId: id, at: new Date(at).toISOString(), actor,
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
  if (!next.lenders[lenderId]) throw new StoreError('Unknown lender.', 'unknown-lender');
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

/** Published sheets usable at `now`: effectiveAt ≤ now < expiresAt, not suspended, store not paused. Sorted by lender. */
export function usableSheets(state, now = new Date()) {
  const at = clockOf(now);
  if (!state || state.paused) return [];
  return Object.keys(state.lenders).sort().map((id) => state.lenders[id]).filter((l) => l.published && !l.suspended &&
    timestamp(l.published.effectiveAt) <= at && at < timestamp(l.published.expiresAt)).map((l) => l.published);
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
