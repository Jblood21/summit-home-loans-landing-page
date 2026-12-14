// Summit Portal (/b/summit-portal). For signed-in Realtor agents and Summit loan officers; the "Summit Portal" page
// draws it. Each caller sees and changes only their own record: the record comes from the signed-in user, never from
// the request. Rules: lib/portal-core (tested in rate-service/bluestep/portal-core.test.mjs).
// HEAD: hands out BlueStep's CSRF token. GET: what the page shows. POST JSON {action, ...}: register, cancel,
// savePacket, getPacket, deletePacket, submitBio. Writes need the CSRF token (the endpoint is marked as changing data).
// Agents see tools and events, and can sign up, only after staff tick "Verified" on their Agent Profile.
import { toolLinks, upcomingEvents, registrationAction, checkPacket } from './lib/portal-core';

const SUMMIT_UNIT = '111111___142185';

function text(v: any): string { return String(v ?? '').trim(); }
function send(status: number, body: unknown) {
  B.net.response.status(status).contentType('application/json; charset=UTF-8');
  B.net.response.header('Cache-Control', 'no-store');
  B.net.response.header('X-Robots-Tag', 'noindex, nofollow');
  B.net.response.out(JSON.stringify(body));
}

function allEvents(): any[] {
  const list: any[] = [];
  let done = false;
  org.forEach((rec) => {
    if (done) return;
    done = true;
    rec.forms.events.forEach((e) => {
      const f = e.fields;
      list.push({ id: e.id().toString(), title: text(f.title.opt().orElse('')), type: text(f.eventType.opt().orElse('')),
        starts: text(f.starts.opt().orElse('')), ends: text(f.ends.opt().orElse('')), location: text(f.location.opt().orElse('')),
        description: text(f.description.opt().orElse('')), published: f.published.opt().orElse(false) === true });
    });
  });
  return list;
}

function agentView(rec: any, user: any) {
  const a = rec.forms.agent.fields;
  const registrations: any[] = [];
  rec.forms.registrations.forEach((r: any) => {
    registrations.push({ eventId: text(r.fields.eventId.opt().orElse('')), title: text(r.fields.eventTitle.opt().orElse('')),
      starts: text(r.fields.eventStarts.opt().orElse('')), cancelled: r.fields.cancelled.opt().orElse(false) === true,
      attended: r.fields.attended.opt().orElse(false) === true });
  });
  const packets: any[] = [];
  rec.forms.packets.forEach((p: any) => {
    packets.push({ id: p.id().toString(), title: text(p.fields.title.opt().orElse('')), address: text(p.fields.address.opt().orElse('')),
      savedAt: text(p.fields.savedAt.opt().orElse('')) });
  });
  const active = a.active.opt().orElse(true) !== false;
  const open = active && a.verified.opt().orElse(false) === true;
  return {
    role: 'agent', name: String(user.fullName()), active,
    verified: a.verified.opt().orElse(false) === true,
    profile: { brokerage: text(a.brokerage.opt().orElse('')), licenseState: text(a.licenseState.opt().orElse('')), licenseNumber: text(a.licenseNumber.opt().orElse('')) },
    tools: open ? toolLinks({ hlReady: a.hlReady.opt().orElse(false) === true, hlLocationId: text(a.hlLocationId.opt().orElse('')), touradoorReady: a.touradoorReady.opt().orElse(false) === true }) : {},
    events: open ? upcomingEvents(allEvents(), new Date()).map((e: any) => ({ ...e, published: undefined })) : [],
    registrations, packets,
  };
}

function loView(rec: any, user: any) {
  const p = rec.forms.profile.fields;
  const licenses: any[] = [];
  rec.forms.licenses.forEach((l: any) => {
    licenses.push({ state: text(l.fields.state.opt().orElse('')), number: text(l.fields.licenseNumber.opt().orElse('')),
      expires: l.fields.expires.opt().map((d: any) => String(d)).orElse(''), warning: text(l.fields.expiryWarning.opt().orElse('')) });
  });
  return {
    role: 'lo', name: text(p.displayName.opt().orElse('')) || String(user.fullName()),
    profile: { title: text(p.title.opt().orElse('')), bio: text(p.bio.opt().orElse('')), pendingBio: text(p.pendingBio.opt().orElse('')),
      bioStatus: text(p.bioStatus.opt().orElse('')), bioReviewNote: text(p.bioReviewNote.opt().orElse('')),
      onWebsite: p.showOnWebsite.opt().orElse(false) === true && p.profileApproved.opt().orElse(false) === true },
    licenses,
  };
}

function agentAction(rec: any, body: any): [number, unknown] {
  const action = String(body.action || '');
  if (rec.forms.agent.fields.active.opt().orElse(true) === false) return [403, { error: 'Your agent access is paused. Contact Summit.' }];
  if ((action === 'register' || action === 'cancel') && rec.forms.agent.fields.verified.opt().orElse(false) !== true) return [403, { error: 'Events open once Summit has checked your details.' }];
  if (action === 'register' || action === 'cancel') {
    const events = allEvents();
    const mine: any[] = [];
    rec.forms.registrations.forEach((r: any) => mine.push({ eventId: text(r.fields.eventId.opt().orElse('')), cancelled: r.fields.cancelled.opt().orElse(false) === true, entry: r }));
    const eventId = String(body.eventId || '');
    const step = registrationAction(action, eventId, events, mine, new Date());
    if (!step.ok) return [400, { error: step.error }];
    const existing = mine.find((m) => m.eventId === eventId);
    if (step.action === 'add') {
      const ev = events.find((e) => e.id === eventId);
      const r = rec.forms.registrations.newEntry();
      r.fields.eventId.val(eventId);
      r.fields.eventTitle.val(ev.title);
      r.fields.eventStarts.val(ev.starts);
      r.fields.registeredAt.val(new Date().toISOString());
    } else if (step.action === 'reopen') {
      existing.entry.fields.cancelled.val(false);
      existing.entry.fields.registeredAt.val(new Date().toISOString());
    } else if (step.action === 'cancel') {
      existing.entry.fields.cancelled.val(true);
    }
    if (step.action !== 'none') B.commit();
    return [200, { ok: true, done: step.action }];
  }
  if (action === 'savePacket') {
    let count = 0;
    rec.forms.packets.forEach(() => { count += 1; });
    const c = checkPacket(body, count);
    if (!c.ok) return [400, { error: c.error }];
    const p = rec.forms.packets.newEntry();
    p.fields.title.val(c.title);
    p.fields.address.val(c.address);
    p.fields.packetJson.val(c.json);
    p.fields.savedAt.val(new Date().toISOString());
    B.commit();
    return [200, { ok: true, id: p.id().toString() }];
  }
  if (action === 'getPacket' || action === 'deletePacket') {
    const found = rec.forms.packets.optById(String(body.id || ''));
    if (!found.isPresent()) return [404, { error: 'Not found.' }];
    const p = found.get();
    if (action === 'deletePacket') { p.entry().delete(); B.commit(); return [200, { ok: true }]; }
    let data: unknown = null;
    try { data = JSON.parse(text(p.fields.packetJson.opt().orElse('')) || 'null'); } catch (e) { data = null; }
    return [200, { id: p.id().toString(), title: text(p.fields.title.opt().orElse('')), address: text(p.fields.address.opt().orElse('')), data }];
  }
  return [400, { error: 'Unknown request.' }];
}

function loAction(rec: any, body: any): [number, unknown] {
  if (String(body.action || '') !== 'submitBio') return [400, { error: 'Unknown request.' }];
  const bio = String(body.bio || '').trim();
  if (!bio) return [400, { error: 'Write the new bio first.' }];
  if (bio.length > 4000) return [400, { error: 'Keep the bio under 4,000 characters.' }];
  // The BioApproval save rule marks it Submitted; a reviewer approves it on the Team Profile.
  rec.forms.profile.fields.pendingBio.val(bio);
  B.commit();
  return [200, { ok: true }];
}

try {
  const method = B.net.request.method();
  const user = B.user;
  const recId = user ? user.optRecord().map((r) => r.id().toString()).orElse('') : '';
  if (method === 'HEAD') {
    B.net.response.status(204);
  } else if (!user || !recId) {
    send(401, { error: 'Sign in to use the Summit portal.' });
  } else {
    for (const q of [org, staff, agents] as any[]) { try { q.currentUnit(SUMMIT_UNIT); } catch (e) { console.warn('SummitPortal: could not pin the unit.'); } }
    const agentRec = agents.optById(recId);
    const staffRec = agentRec.isPresent() ? null : staff.optById(recId);
    if (!agentRec.isPresent() && !(staffRec && staffRec.isPresent())) {
      send(403, { error: 'This sign-in is not set up for the Summit portal. Contact Summit.' });
    } else if (method === 'GET') {
      send(200, agentRec.isPresent() ? agentView(agentRec.get(), user) : loView(staffRec!.get(), user));
    } else if (method === 'POST') {
      let body: any = null;
      try { body = JSON.parse(String(B.net.request.content() || '')); } catch (e) { body = null; }
      if (!body || typeof body !== 'object') send(400, { error: 'Send JSON.' });
      else {
        const [status, out] = agentRec.isPresent() ? agentAction(agentRec.get(), body) : loAction(staffRec!.get(), body);
        send(status, out);
      }
    } else {
      send(405, { error: 'Use GET or POST.' });
    }
  }
} catch (e) {
  // Never the request body or another person's data in the answer or the log.
  console.error(`SummitPortal failed: ${String(e)}`);
  send(503, { error: 'Something went wrong. Try again shortly.' });
}
