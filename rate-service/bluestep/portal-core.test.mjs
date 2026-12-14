import test from 'node:test';
import assert from 'node:assert/strict';
import { toolLinks, locationIdProblem, upcomingEvents, registrationAction, checkPacket, SUMMIT_LOCATION_ID, MAX_PACKETS } from './portal-core.mjs';

const ID = 'Abcdefghij0123456789';

test('tool links show only ready tools', () => {
  assert.deepEqual(Object.keys(toolLinks({})), ['loanBaseCamp']);
  assert.ok(toolLinks({ touradoorReady: true }).touradoor);
  assert.equal(toolLinks({ hlReady: true, hlLocationId: ID }).highLevel, `https://app.gohighlevel.com/v2/location/${ID}/dashboard`);
  assert.equal(toolLinks({ hlReady: true, hlLocationId: SUMMIT_LOCATION_ID }).highLevel, undefined);
  assert.equal(toolLinks({ hlReady: false, hlLocationId: ID }).highLevel, undefined);
});

test('sub-account id checks', () => {
  assert.equal(locationIdProblem(''), '');
  assert.equal(locationIdProblem(ID), '');
  assert.match(locationIdProblem('https://app.gohighlevel.com/x'), /20 letters/);
  assert.match(locationIdProblem(SUMMIT_LOCATION_ID), /Summit's own/);
});

const now = new Date('2026-12-10T12:00:00Z');
const events = [
  { id: 'a', published: true, starts: '2026-12-20T17:00:00Z' },
  { id: 'b', published: true, starts: '2026-12-12T17:00:00Z' },
  { id: 'c', published: false, starts: '2026-12-15T17:00:00Z' },
  { id: 'd', published: true, starts: '2026-12-01T17:00:00Z' },
  { id: 'e', published: true, starts: 'soon' },
];

test('upcoming events: published, not ended, soonest first', () => {
  assert.deepEqual(upcomingEvents(events, now).map((e) => e.id), ['b', 'a']);
});

test('register and cancel', () => {
  assert.deepEqual(registrationAction('register', 'a', events, [], now), { ok: true, action: 'add' });
  assert.equal(registrationAction('register', 'c', events, [], now).ok, false);
  assert.equal(registrationAction('register', 'd', events, [], now).ok, false);
  assert.equal(registrationAction('register', 'a', events, [{ eventId: 'a', cancelled: false }], now).action, 'none');
  assert.equal(registrationAction('register', 'a', events, [{ eventId: 'a', cancelled: true }], now).action, 'reopen');
  assert.equal(registrationAction('cancel', 'a', events, [{ eventId: 'a', cancelled: false }], now).action, 'cancel');
  assert.equal(registrationAction('cancel', 'x', events, [], now).action, 'none');
  assert.equal(registrationAction('delete', 'a', events, [], now).ok, false);
});

test('packet checks', () => {
  assert.equal(checkPacket(null, 0).ok, false);
  assert.equal(checkPacket({ data: {} }, 0).ok, false);
  assert.equal(checkPacket({ title: 'Main St', data: { x: 1 } }, MAX_PACKETS).ok, false);
  assert.equal(checkPacket({ title: 'Big', data: 'x'.repeat(300000) }, 0).ok, false);
  const ok = checkPacket({ title: ' 12 Main St ', address: '12 Main St', data: { rooms: 3 } }, 0);
  assert.deepEqual([ok.ok, ok.title, ok.json], [true, '12 Main St', '{"rooms":3}']);
});
