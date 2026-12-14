// Rules for the BlueStep agent and loan officer portal (Summit Portal endpoint). Pure functions, tested in
// portal-core.test.mjs; port.mjs copies this file to ts/portal-core.ts.
// Tool links follow portal/lib/agent-tools.mjs: only status and the HighLevel sub-account ID are stored, never
// passwords or tokens, and access never depends on referrals (12 CFR 1024.14).
export const LOANBASECAMP_URL = 'https://loanbasecamp.com/login';
export const TOURADOOR_URL = 'https://www.touradoor.com/admin';
export const HIGHLEVEL_APP = 'https://app.gohighlevel.com';
export const SUMMIT_LOCATION_ID = 'WvPLbWQpIrQr553xnGHx';
export const MAX_PACKETS = 50;
export const MAX_PACKET_BYTES = 200000;
const LOCATION_ID = /^[A-Za-z0-9]{20}$/;

/** Problem with a sub-account ID, or '' when it is fine (empty is fine). */
export function locationIdProblem(id) {
  const v = String(id || '').trim();
  if (!v) return '';
  if (!LOCATION_ID.test(v)) return 'Enter only the sub-account ID: 20 letters and numbers, not a web address.';
  if (v === SUMMIT_LOCATION_ID) return "That's Summit's own sub-account. Enter the agent's.";
  return '';
}

/** The links a signed-in agent sees. */
export function toolLinks({ hlReady, hlLocationId, touradoorReady }, highLevelOrigin = HIGHLEVEL_APP) {
  const links = { loanBaseCamp: LOANBASECAMP_URL };
  if (touradoorReady === true) links.touradoor = TOURADOOR_URL;
  const id = String(hlLocationId || '').trim();
  if (hlReady === true && id && !locationIdProblem(id)) links.highLevel = `${highLevelOrigin}/v2/location/${id}/dashboard`;
  return links;
}

function time(v) { const t = Date.parse(String(v || '')); return Number.isNaN(t) ? null : t; }

/** Published events that have not ended, soonest first. An event with no readable start is left out. */
export function upcomingEvents(events, now = new Date()) {
  const n = now.getTime();
  return events
    .filter((e) => e.published === true && time(e.starts) !== null && (time(e.ends) ?? time(e.starts)) >= n)
    .sort((a, b) => time(a.starts) - time(b.starts));
}

/**
 * What a register or cancel request may do. registrations: the agent's own [{eventId, cancelled}].
 * Returns {ok:false, error} or {ok:true, action:'add'|'reopen'|'cancel'|'none'}.
 */
export function registrationAction(kind, eventId, events, registrations, now = new Date()) {
  const event = upcomingEvents(events, now).find((e) => e.id === eventId);
  const mine = registrations.find((r) => r.eventId === eventId);
  if (kind === 'register') {
    if (!event) return { ok: false, error: 'That event is not open for sign-up.' };
    if (!mine) return { ok: true, action: 'add' };
    return { ok: true, action: mine.cancelled ? 'reopen' : 'none' };
  }
  if (kind === 'cancel') {
    if (!mine || mine.cancelled) return { ok: true, action: 'none' };
    return { ok: true, action: 'cancel' };
  }
  return { ok: false, error: 'Unknown request.' };
}

/** Checks a packet the appraisal prep tool sends. Returns {ok, error?, title, address, json}. */
export function checkPacket(body, count) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Nothing to save.' };
  const title = String(body.title || '').trim().slice(0, 120);
  if (!title) return { ok: false, error: 'Give the packet a name.' };
  const json = JSON.stringify(body.data ?? {});
  if (json.length > MAX_PACKET_BYTES) return { ok: false, error: 'That packet is too large to save.' };
  if (count >= MAX_PACKETS) return { ok: false, error: `You can keep up to ${MAX_PACKETS} packets. Delete one first.` };
  return { ok: true, title, address: String(body.address || '').trim().slice(0, 200), json };
}
