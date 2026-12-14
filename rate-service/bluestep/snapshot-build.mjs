// Builds the pricing snapshot from Rate Sheet entries and checks which sheets a quote may use. No imports, so the
// PricingSnapshot formula carries only this file. Same rules as src/sheet-store.mjs slotStatus().
export const SNAPSHOT_VERSION = 1;
const ms = (t) => (t ? Date.parse(t) : NaN);

/**
 * rows: [{ status, sheet }] — status is the Rate Sheet status label, sheet the parsed Sheet data (or null).
 * profiles: { lenderId: profile }, suspended: [lenderId], paused: boolean.
 */
export function buildSnapshot({ rows, profiles = {}, miCard = null, suspended = [], paused = false, now = new Date() }) {
  const lenders = {}, problems = [];
  for (const { status, sheet } of rows) {
    if (!sheet || typeof sheet !== 'object' || !sheet.lenderId || !Array.isArray(sheet.states)) continue;
    for (const st of sheet.states) {
      const slot = ((lenders[sheet.lenderId] ??= {})[st] ??= { published: null, newestSeen: null });
      // newestSeen counts every sheet received, so a newer unapproved sheet stops an older approved one.
      if (!slot.newestSeen || ms(sheet.effectiveAt) > ms(slot.newestSeen)) slot.newestSeen = sheet.effectiveAt;
      if (status === 'Approved' && (!slot.published || ms(sheet.effectiveAt) > ms(slot.published.effectiveAt))) slot.published = sheet;
    }
  }
  let oldest = null;
  for (const id of Object.keys(lenders)) for (const st of Object.keys(lenders[id])) {
    const p = lenders[id][st].published;
    if (p && (!oldest || ms(p.effectiveAt) < ms(oldest))) oldest = p.effectiveAt;
  }
  return { snapshot: { version: SNAPSHOT_VERSION, builtAt: now.toISOString(), paused, suspended: [...suspended], lenders, profiles, miCard }, oldest, problems };
}

export function slotStatus(snap, lenderId, usState, now = new Date()) {
  const slot = snap.lenders?.[lenderId]?.[usState], at = now.getTime();
  if (!slot?.published) return 'none';
  if (snap.paused) return 'paused';
  if (snap.suspended.includes(lenderId)) return 'suspended';
  const p = slot.published;
  if (!(ms(p.effectiveAt) <= at && at < ms(p.expiresAt))) return 'not-current';
  if (ms(slot.newestSeen) > ms(p.effectiveAt) && ms(slot.newestSeen) <= at) return 'superseded';
  return 'usable';
}

export const usableSheets = (snap, usState, now = new Date()) =>
  Object.keys(snap.lenders ?? {}).sort().filter((id) => slotStatus(snap, id, usState, now) === 'usable').map((id) => snap.lenders[id][usState].published);

