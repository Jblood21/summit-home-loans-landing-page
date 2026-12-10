// Data and actions behind the lender sheet screen (/admin/sheets). server.mjs handles sign-in and same-window checks first.
import { micro, splitLadder, validateLenderSheet } from './lender-sheet.mjs';
import { FactsError, loadFacts, pricingFacts, recordCompLimit, recordMiCard, saveFacts } from './lender-facts.mjs';
import { priceScenario } from './pricing.mjs';
import { toScenario } from './live-quote.mjs';
import { StoreError, discardDraft, getSlot, loadStore, publishDraft, resumeLender, setPaused, slotStatus, suspendLender, updateStore } from './sheet-store.mjs';
import { READABLE_LENDERS, loadSavedSheets } from './intake/load-drafts.mjs';
import { DEFAULT_LOCK_DAYS } from './pricing-config.mjs';

export const LENDER_NAMES = Object.freeze({ provident: 'Provident Funding', amwest: 'AmWest Funding' });
const HISTORY_SHOWN = 20;
export class AdminError extends Error { constructor(message, status = 400, details = []) { super(message); this.status = status; this.details = details; } }

const base = { purpose: 'purchase', occupancy: 'primary', units: 1, propertyType: 'single-family' };
/** Same four made-up borrowers every time, so two sheets can be compared side by side. */
export const CHECK_SCENARIOS = Object.freeze([
  { name: 'Conventional, 20% down, 760 score', request: { ...base, option: 'CONV5', price: 450000, downPayment: 90000, fico: 760 } },
  { name: 'Conventional, 5% down, 740 score', request: { ...base, option: 'CONV5', price: 450000, fico: 740 } },
  { name: 'Conventional, 3% down, first-time buyer, 700 score', request: { ...base, option: 'CONV3', price: 400000, fico: 700, firstTimeBuyer: true } },
  { name: 'FHA, 3.5% down, 680 score', request: { ...base, option: 'FHA35', price: 400000, fico: 680 } },
]);

const sheetSummary = (sheet, id) => sheet && { sheetId: id, effectiveAt: sheet.effectiveAt, expiresAt: sheet.expiresAt, products: sheet.products.map((p) => p.lenderProgramName) };

export function listSheets({ storeFile, factsFile, liveEnabled, now }) {
  const store = loadStore(storeFile), facts = loadFacts(factsFile);
  const ids = [...new Set([...READABLE_LENDERS, ...Object.keys(store.lenders)])].sort();
  const missing = ids.filter((id) => !facts.lenders[id]?.compLimits).map((id) => `${LENDER_NAMES[id] ?? id}: compensation limit`);
  const covered = new Set((facts.miCard?.rows ?? []).flatMap((r) => r.variants));
  if (!covered.has('standard')) missing.push('Mortgage insurance card for conventional loans with less than 20% down');
  return {
    liveEnabled, paused: store.paused, at: now.toISOString(), missing,
    miCard: facts.miCard && { cells: facts.miCard.rows.length, programs: [...covered], source: facts.miCard.source, recordedBy: facts.miCard.recordedBy, at: facts.miCard.at },
    lenders: ids.map((id) => {
      const lender = store.lenders[id];
      return {
        id, name: LENDER_NAMES[id] ?? id, suspended: !!lender?.suspended,
        suspendedReason: lender?.suspended ? store.history.findLast((h) => h.event === 'suspended' && h.lenderId === id)?.reason ?? null : null,
        compLimit: facts.lenders[id] ?? null,
        states: Object.keys(lender?.states ?? {}).sort().map((usState) => {
          const slot = getSlot(store, id, usState);
          return { state: usState, status: slotStatus(store, id, usState, now), published: sheetSummary(slot.published, slot.publishedId),
            draft: slot.draft && { ...sheetSummary(slot.draft.sheet, slot.draft.sheetId), savedAt: slot.draft.savedAt, warnings: slot.draft.warnings.length } };
        }),
      };
    }),
    history: store.history.slice(-HISTORY_SHOWN).reverse().map(({ event, lenderId, state, at, actor, reason }) => ({ event, lender: lenderId ? LENDER_NAMES[lenderId] ?? lenderId : null, state: state ?? null, at, actor, reason: reason ?? null })),
  };
}

function price(sheet, request, usState, facts) {
  if (!sheet) return null;
  // Priced one minute after the sheet takes effect, so a draft can be checked after its window closed.
  const r = priceScenario({ sheets: [sheet], ...pricingFacts(facts), scenario: toScenario({ ...request, state: usState }), now: new Date(Date.parse(sheet.effectiveAt) + 60_000) });
  return r.status === 'available'
    ? { options: r.options.map((o) => ({ role: o.role, ratePct: o.ratePct, aprPct: o.aprPct, points: o.points, pointsPct: o.pointsPct, monthlyPi: o.monthlyPi, monthlyMi: o.monthlyMi })) }
    : { options: [], reason: r.missing?.length ? `Missing: ${r.missing.join('; ')}` : [...new Set([r.reason, ...(r.excluded ?? []).map((x) => x.reason)])].join(', ') };
}

const cells = (a, prefix = []) => (a.kind === 'flat' ? [['', a.value]]
  : (function walk(values, depth, path) {
    if (depth === a.axes.length) return [[path.join(', '), values]];
    return values.flatMap((v, i) => walk(v, depth + 1, [...path, `${a.axes[depth].key} ${a.axes[depth].bands[i].join('–')}`]));
  })(a.values, 0, prefix));

/** Draft beside the published sheet: every quoted price, each adjustment that changed, and the four check scenarios. */
export function compareSheets({ storeFile, factsFile, lenderId, usState, now }) {
  const store = loadStore(storeFile), slot = getSlot(store, lenderId, usState), facts = loadFacts(factsFile);
  if (!slot.draft && !slot.published) throw new AdminError('There is no sheet for this lender and state.', 404);
  const draft = slot.draft?.sheet ?? null, published = slot.published, shown = draft ?? published;
  const keyed = (sheet) => new Map((sheet?.products ?? []).map((p) => [`${p.productId}@${p.variant}`, p]));
  const before = keyed(published), after = keyed(draft);
  const ladders = [...new Set([...before.keys(), ...after.keys()])].map((key) => {
    const rows = (p) => new Map((p ? p.ladder.filter((r) => r.lockDays === DEFAULT_LOCK_DAYS) : []).map((r) => [r.ratePct, r.price]));
    const a = rows(before.get(key)), b = rows(after.get(key)), p = after.get(key) ?? before.get(key);
    const dropped = new Set(splitLadder(p.ladder.filter((r) => r.lockDays === DEFAULT_LOCK_DAYS)).dropped.map((r) => r.ratePct));
    return { program: p.lenderProgramName, lenderFee: p.lenderFee ?? null, maxLoan: p.loanAmount.max,
      rows: [...new Set([...a.keys(), ...b.keys()])].sort((x, y) => x - y).map((ratePct) => ({ ratePct, published: a.get(ratePct) ?? null, draft: b.get(ratePct) ?? null, notQuoted: dropped.has(ratePct) })) };
  });
  const changes = [];
  if (draft && published) {
    const old = new Map(published.adjustments.map((a) => [a.id, a])), fresh = new Map(draft.adjustments.map((a) => [a.id, a]));
    for (const id of new Set([...old.keys(), ...fresh.keys()])) {
      const a = old.get(id), b = fresh.get(id);
      const was = new Map(a ? cells(a) : []), is = new Map(b ? cells(b) : []);
      for (const where of new Set([...was.keys(), ...is.keys()])) {
        const x = was.get(where), y = is.get(where);
        if (x === y || (typeof x === 'number' && typeof y === 'number' && micro(x) === micro(y))) continue;
        changes.push({ table: (b ?? a).source.table, where, published: x ?? null, draft: y ?? null });
      }
    }
  }
  const sameReader = published && draft && published.parser.adapter === draft.parser.adapter && published.parser.version === draft.parser.version;
  return {
    lenderId, name: LENDER_NAMES[lenderId] ?? lenderId, state: usState, status: slotStatus(store, lenderId, usState, now), lockDays: DEFAULT_LOCK_DAYS,
    draft: sheetSummary(draft, slot.draft?.sheetId), published: sheetSummary(published, slot.publishedId), notes: shown.notes ?? [],
    warnings: draft ? validateLenderSheet(draft, { now, previous: published }).warnings : [], needsParityRef: !!draft && !sameReader,
    draftIsCurrent: !!draft && Date.parse(draft.effectiveAt) <= now && now < Date.parse(draft.expiresAt),
    ladders, adjustmentChanges: changes,
    scenarios: CHECK_SCENARIOS.map(({ name, request }) => ({ name, draft: price(draft, request, usState, facts), published: price(published, request, usState, facts) })),
  };
}

/** Runs one action from the screen. Every change records who made it. */
export function sheetAction(action, request, { storeFile, factsFile, dataDir, liveEnabled, now }) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) throw new AdminError('Nothing was sent.');
  const actor = typeof request.name === 'string' ? request.name.trim() : '';
  if (actor.length < 2 || actor.length > 80 || /[\u0000-\u001F\u007F]/.test(actor)) throw new AdminError('Enter your name.');
  const { lenderId, state: usState, approval } = request;
  const change = (fn) => { updateStore(storeFile, fn); return { ok: true }; };
  try {
    switch (action) {
      case 'load': return { ok: true, result: loadSavedSheets({ dataDir, storeFile, now, actor }) };
      case 'publish': {
        if (typeof request.sheetId !== 'string') throw new AdminError('Open the draft before publishing it.');
        if (!Array.isArray(request.acknowledged)) throw new AdminError('Acknowledge every warning before publishing.');
        return change((s) => publishDraft(s, lenderId, usState, { approval, expectedId: request.sheetId, parityRef: request.parityRef, acknowledged: request.acknowledged, now, liveEnabled, actor }));
      }
      case 'discard': return change((s) => discardDraft(s, lenderId, usState, { approval, now, actor }));
      case 'pause': return change((s) => setPaused(s, true, { approval, now, actor }));
      case 'resume': return change((s) => setPaused(s, false, { approval, now, actor }));
      case 'suspend-lender':
        if (!READABLE_LENDERS.includes(lenderId) && !Object.hasOwn(loadStore(storeFile).lenders, lenderId)) throw new AdminError('Unknown lender.');
        return change((s) => suspendLender(s, lenderId, { reason: request.reason, now, actor }));
      case 'resume-lender': return change((s) => resumeLender(s, lenderId, { approval, now, actor }));
      case 'comp-limit': saveFacts(factsFile, recordCompLimit(loadFacts(factsFile), lenderId, { ...request, recordedBy: actor }, now)); return { ok: true };
      case 'mi-card': saveFacts(factsFile, recordMiCard(loadFacts(factsFile), { ...request, recordedBy: actor }, now)); return { ok: true };
      default: throw new AdminError('Page not found.', 404);
    }
  } catch (e) {
    if (e instanceof FactsError) throw new AdminError(e.message);
    if (e instanceof StoreError) throw new AdminError(e.message, e.code === 'live-disabled' ? 403 : ['duplicate', 'older', 'draft-changed', 'busy'].includes(e.code) ? 409 : 400, e.details);
    throw e;
  }
}
