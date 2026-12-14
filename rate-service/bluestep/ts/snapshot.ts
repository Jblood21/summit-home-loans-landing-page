// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
import { priceScenario } from './pricing';
import { PUBLIC_FIELDS, publicQuote, toScenario } from './live-quote';
import { INPUT_MESSAGE, FALLBACK_MESSAGE } from './pricing';
import { usableSheets } from './snapshot-build';
export { buildSnapshot, slotStatus, usableSheets, SNAPSHOT_VERSION } from './snapshot-build';
const CHECK = { status: 'unavailable', reason: 'check-details', message: INPUT_MESSAGE, options: [] };
export const badRequest = (request) => !request || typeof request !== 'object' || Array.isArray(request) || Object.keys(request).some((k) => !PUBLIC_FIELDS.includes(k));
export const OFF = Object.freeze({ status: 'unavailable', reason: 'call-summit', message: FALLBACK_MESSAGE, options: [] });
export const answerOff = (request) => (badRequest(request) ? [400, CHECK] : [200, OFF]);
export function answerQuote(snap, request, now = new Date()) {
if (badRequest(request)) return [400, CHECK];
const result = priceScenario({ sheets: usableSheets(snap, request.state, now), profiles: snap.profiles ?? {}, miCard: snap.miCard ?? null, scenario: toScenario(request), now });
return [200, publicQuote(result, request)];
}
