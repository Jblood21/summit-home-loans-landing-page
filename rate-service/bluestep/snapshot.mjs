// BlueStep side of the sheet store: the Rate Sheet entries become one pricing snapshot, and the quote reads
// only that snapshot. Same rules as src/sheet-store.mjs slotStatus(); checked by bluestep/snapshot.test.mjs.
import { priceScenario } from './lib/pricing.mjs';
import { PUBLIC_FIELDS, publicQuote, toScenario } from './lib/live-quote.mjs';
import { INPUT_MESSAGE, FALLBACK_MESSAGE } from './lib/pricing.mjs';
import { usableSheets } from './snapshot-build.mjs';
export { buildSnapshot, slotStatus, usableSheets, SNAPSHOT_VERSION } from './snapshot-build.mjs';

const CHECK = { status: 'unavailable', reason: 'check-details', message: INPUT_MESSAGE, options: [] };

/** One public quote. Refuses anything beyond loan details, as public-server.mjs does. Returns [httpStatus, body]. */
export const badRequest = (request) => !request || typeof request !== 'object' || Array.isArray(request) || Object.keys(request).some((k) => !PUBLIC_FIELDS.includes(k));
export const OFF = Object.freeze({ status: 'unavailable', reason: 'call-summit', message: FALLBACK_MESSAGE, options: [] });

/** With live quotes off: refuse bad input, otherwise the call-Summit answer (public-server.mjs with enableLive false). */
export const answerOff = (request) => (badRequest(request) ? [400, CHECK] : [200, OFF]);

export function answerQuote(snap, request, now = new Date()) {
  if (badRequest(request)) return [400, CHECK];
  const result = priceScenario({ sheets: usableSheets(snap, request.state, now), profiles: snap.profiles ?? {}, miCard: snap.miCard ?? null, scenario: toScenario(request), now });
  return [200, publicQuote(result, request)];
}
