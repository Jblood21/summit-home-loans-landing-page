// Consent bar and analytics/ad tags (dist/consent.mjs, dist/analytics-config.mjs, dist/track.mjs,
// tools/build-production.mjs). Tags load on page open (City Creek method, 2026-12-09); GPC or Turn off keeps them
// off; empty IDs load nothing; the preview CSP never changes. GTM, Clarity, LinkedIn, Microsoft UET and call
// tracking (docs/analytics/tag-plan.md, docs/compliance/tracking-legal-review.md) follow the same rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {start, consentState, cleanLocation, intentOfHref, pageType, ids, anyId, pageTags, cleanEvent, isPaidVisit, vendorNames,
  panelText, STORAGE_KEY, PAID_KEY, GTM_SRC, DENIED_REGIONS, CLARITY_MASK} from '../../dist/consent.mjs';
import {TRACK_EVENT, LEAD_TIER} from '../../dist/track.mjs';
import {FORMS} from '../../dist/lead-forms.mjs';
import * as SITE_CONFIG from '../../dist/analytics-config.mjs';
import {container, OUT as GTM_FILE} from '../analytics/build-gtm-container.mjs';
import {build as buildSite, hasLeadForm} from '../build-production.mjs';
import {contentSecurityPolicy, ANALYTICS_SOURCES} from '../security/site-policy.mjs';

const TEST_CONFIG = {
  GA4_ID: 'G-TEST1234', GOOGLE_ADS_ID: 'AW-1234567890', META_PIXEL_ID: '1234567890123',
  GOOGLE_ADS_LABELS: {call: 'CallLbl1', apply: 'ApplyLbl', booking: 'BookLbl1', lead: 'LeadLbl1'},
  AD_FREE_PATHS: ['/home-plan/'], APPLY_LINKS: ['my1003app.com'], BOOKING_LINKS: ['/booking-preview/'],
  SUMMIT_TEL: ['+18018558535'],
};
// Every tool switched on, for the GTM tests.
const ALL_CONFIG = {
  ...TEST_CONFIG, AD_FREE_PATHS: ['/home-plan/'], GTM_ID: 'GTM-TEST123', CLARITY_ID: 'abcd1234ef',
  LINKEDIN_PARTNER_ID: '1234567', LINKEDIN_CONVERSIONS: {partner_signup: '7654321', event_rsvp: '', training_download: ''},
  LINKEDIN_PATHS: ['/realtors/'], MS_UET_ID: '987654321', CALL_TRACKING_SRC: 'https://calls.example.com/dni.js',
  CALL_TRACKING_OFF_PATHS: ['/licensing/', '/disclosures/', '/privacy-policy/', '/terms-and-conditions/'],
  CALL_TRACKING_COOKIE: 'hl_dni',
  GOOGLE_ADS_LABELS: {...TEST_CONFIG.GOOGLE_ADS_LABELS, nurture: 'NurtLbl1', quote: 'QuoteLbl', partner: 'PartLbl1'},
};
const THIRD_PARTY = /googletagmanager|google-analytics|doubleclick|googleadservices|facebook|clarity\.ms|licdn|linkedin|bing\.com/;
const NEW_TOOLS = /gtm\.js|clarity|licdn|bat\.bing|calls\.example/;
const LOADS_BAR = /<script[^>]*src="\/consent\.mjs"/;

// ---- A tiny DOM, just enough for consent.mjs ----
class El {
  constructor(tag, doc) { this.tagName = tag.toUpperCase(); this.doc = doc; this.attrs = {}; this.children = []; this.parent = null; this.listeners = {}; this.text = ''; this.classes = new Set(); }
  get classList() { return {add: (c) => this.classes.add(c), remove: (c) => this.classes.delete(c), contains: (c) => this.classes.has(c)}; }
  set textContent(v) { this.text = v; } get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  set src(v) { this.attrs.src = v; } get src() { return this.attrs.src; }
  append(...ns) { for (const n of ns) { n.parent = this; this.children.push(n); } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  after(n) { const p = this.parent; n.parent = p; p.children.splice(p.children.indexOf(this) + 1, 0, n); }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  focus() { this.doc.activeElement = this; }
  matches(sel) {
    if (sel === 'a[href]') return this.tagName === 'A' && 'href' in this.attrs;
    if (sel === 'form[data-lead-form]') return this.tagName === 'FORM' && 'data-lead-form' in this.attrs;
    return false;
  }
  closest(sel) { for (let n = this; n; n = n.parent) if (n.matches && n.matches(sel)) return n; return null; }
  all() { return [this, ...this.children.flatMap((c) => c.all())]; }
  fire(type) {
    const e = {type, target: this, defaultPrevented: false, key: '', preventDefault() { this.defaultPrevented = true; }};
    for (let n = this; n; n = n.parent) for (const f of n.listeners[type] || []) f(e);
    for (const f of this.doc.listeners[type] || []) f(e);
    return e;
  }
}
function makePage({pathname = '/', gpc = false, dnt = false, stored = null, footer = true, search = '?email=name%40example.com&utm_source=fb', paidFlag = false} = {}) {
  const doc = {listeners: {}, cookie: '', activeElement: null};
  doc.createElement = (t) => new El(t, doc);
  doc.head = new El('head', doc); doc.body = new El('body', doc);
  doc.addEventListener = (t, f) => (doc.listeners[t] ||= []).push(f);
  let privacy = null;
  if (footer) {
    const f = new El('footer', doc); privacy = new El('a', doc); privacy.setAttribute('href', '/privacy-policy/');
    f.append(privacy); doc.body.append(f);
  }
  doc.querySelector = (sel) => (sel === 'footer a[href="/privacy-policy/"]' ? privacy : null);
  doc.querySelectorAll = (sel) => doc.body.all().filter((n) => (sel.includes('form') && n.tagName === 'FORM') || (sel === 'main' && n.tagName === 'MAIN'));
  const store = new Map(stored ? [[STORAGE_KEY, JSON.stringify({choice: stored})]] : []);
  const session = new Map(paidFlag ? [[PAID_KEY, '1']] : []);
  const win = {
    location: {href: 'https://summithomeloans.com' + pathname + search + '#x', pathname, search, hostname: 'summithomeloans.com', reloaded: 0, reload() { this.reloaded++; }},
    navigator: {...(gpc ? {globalPrivacyControl: true} : {}), ...(dnt ? {doNotTrack: '1'} : {})},
    localStorage: {getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v)},
    sessionStorage: {getItem: (k) => (session.has(k) ? session.get(k) : null), setItem: (k, v) => session.set(k, v), removeItem: (k) => session.delete(k)},
  };
  // What dist/track.mjs does in a browser: a "summit:track" event on the document.
  const track = (name, params) => { for (const f of doc.listeners[TRACK_EVENT] || []) f({detail: {name, params}}); };
  const find = (pred) => doc.body.all().concat(doc.head.all()).filter(pred);
  return {doc, win, store, session, privacy, track,
    scripts: () => doc.head.children.filter((c) => c.tagName === 'SCRIPT').map((c) => c.src),
    bar: () => find((n) => n.attrs.class === 'summit-consent')[0],
    button: (choice) => find((n) => n.attrs['data-choice'] === choice)[0],
    settings: () => find((n) => n.attrs.class === 'summit-cookie-settings')[0]};
}
const run = (page, config = TEST_CONFIG) => start({config, window: page.win, document: page.doc});

test('site IDs: GA4 is Summit own (2026-12-09); ad IDs still empty', () => {
  assert.match(SITE_CONFIG.GA4_ID, /^G-[A-Z0-9]{4,20}$/);
  assert.equal(SITE_CONFIG.GOOGLE_ADS_ID, '');
  assert.equal(SITE_CONFIG.META_PIXEL_ID, '');
  for (const v of Object.values(SITE_CONFIG.GOOGLE_ADS_LABELS)) assert.equal(v, '');
  assert.match(SITE_CONFIG.GTM_ID, /^GTM-[A-Z0-9]{4,12}$/);
  for (const k of ['LINKEDIN_PARTNER_ID', 'MS_UET_ID', 'CALL_TRACKING_SRC']) assert.equal(SITE_CONFIG[k], '', k + ' must stay empty until Alan sends it');
  for (const v of Object.values(SITE_CONFIG.LINKEDIN_CONVERSIONS)) assert.equal(v, '');
  for (const p of ['/licensing/', '/disclosures/', '/privacy-policy/', '/terms-and-conditions/']) assert.ok(SITE_CONFIG.CALL_TRACKING_OFF_PATHS.includes(p), p + ' never gets a tracking number');
  assert.equal(Object.keys(LEAD_TIER).sort().join(), Object.keys(FORMS).sort().join(), 'every lead form has a tier');
});

test('every new tool stays off while its ID is empty', () => {
  const page = makePage({search: '?gclid=abc'});
  assert.equal(run(page, {...SITE_CONFIG, GA4_ID: 'G-TEST1234', GTM_ID: ''}), 'on');
  assert.ok(!page.scripts().some((s) => NEW_TOOLS.test(s)), 'only GA4 loads: ' + page.scripts().join());
  assert.equal(page.win.dataLayer.some((a) => a.event === 'summit_config'), false, 'no GTM config without GTM_ID');
  const t = pageTags({...SITE_CONFIG, GTM_ID: ''}, '/realtors/');
  for (const k of ['gtm', 'ads', 'meta', 'clarity', 'linkedin', 'uet', 'callTracking']) assert.ok(!t[k], k + ' is off');
  // Clarity, LinkedIn and UET only load through GTM: on their own they switch nothing on.
  const noGtm = {CLARITY_ID: 'abcd1234ef', LINKEDIN_PARTNER_ID: '1234567', MS_UET_ID: '987654321', LINKEDIN_PATHS: ['/']};
  assert.equal(anyId(ids(noGtm)), false);
  assert.equal(run(makePage(), noGtm), 'off');
  // Badly formed new IDs count as empty; call tracking must be https.
  const bad = ids({GTM_ID: 'GTM_x', CLARITY_ID: 'a b', LINKEDIN_PARTNER_ID: 'li', MS_UET_ID: 'x', CALL_TRACKING_SRC: 'http://calls.example.com/x.js'});
  assert.deepEqual([bad.gtm, bad.clarity, bad.linkedin, bad.uet, bad.callTracking], ['', '', '', '', '']);
  assert.equal(ids({CALL_TRACKING_SRC: 'javascript:alert(1)'}).callTracking, '');
});

test('empty IDs: no bar, no footer link, nothing loads', () => {
  const page = makePage();
  const EMPTY = {...SITE_CONFIG, GA4_ID: '', GTM_ID: '', GOOGLE_ADS_ID: '', META_PIXEL_ID: ''};
  assert.equal(run(page, EMPTY), 'off');
  assert.equal(page.bar(), undefined);
  assert.equal(page.settings(), undefined);
  assert.deepEqual(page.scripts(), []);
  assert.equal(page.win.gtag, undefined);
  assert.equal(page.win.fbq, undefined);
  // Badly formed IDs count as empty.
  assert.equal(run(makePage(), {GA4_ID: 'UA-123', GOOGLE_ADS_ID: '123', META_PIXEL_ID: 'abc'}), 'off');
});

test('tags load when the page opens, with no bar; GA4, Google Ads and Meta', () => {
  const page = makePage();
  assert.equal(run(page), 'on');
  assert.equal(page.bar(), undefined, 'no banner');
  assert.ok(page.settings(), 'footer link shows');
  assert.equal(page.privacy.parent.children[1], page.settings(), 'Cookie settings sits right after Privacy policy');
  assert.equal(page.doc.activeElement, null);
  const src = page.scripts();
  assert.ok(src.includes('https://www.googletagmanager.com/gtag/js?id=G-TEST1234'));
  assert.ok(src.includes('https://connect.facebook.net/en_US/fbevents.js'));
  const configs = page.win.dataLayer.filter((a) => a[0] === 'config');
  assert.deepEqual(configs.map((a) => a[1]), ['G-TEST1234', 'AW-1234567890']);
  assert.equal(configs[0][2].allow_google_signals, false);
  assert.equal(configs[0][2].page_location, 'https://summithomeloans.com/?utm_source=fb', 'query values other than campaign tags are dropped');
  // Meta: no automatic config, init with the ID only (no advanced matching), PageView.
  const q = page.win.fbq.queue.map((a) => [...a]);
  assert.deepEqual(q, [['set', 'autoConfig', false, '1234567890123'], ['init', '1234567890123'], ['track', 'PageView']]);
});

test('a stored opt-out loads nothing and shows no bar; Turn on loads the tags once', () => {
  const no = makePage({stored: 'decline'});
  assert.equal(run(no), 'decline');
  assert.equal(no.bar(), undefined);
  assert.deepEqual(no.scripts(), []);
  no.settings().fire('click');
  assert.ok(no.bar(), 'Cookie settings opens the panel');
  assert.equal(no.button('decline'), undefined, 'already off');
  no.button('accept').fire('click');
  assert.equal(JSON.parse(no.store.get(STORAGE_KEY)).choice, 'accept');
  assert.equal(no.scripts().length, 2);
  no.settings().fire('click');
  no.button('close').fire('click');
  assert.equal(no.scripts().length, 2, 'not loaded twice');
});

test('Turn off stores the opt-out, clears tag cookies and reloads without tags', () => {
  const was = makePage();
  run(was);
  was.settings().fire('click');
  assert.ok(was.bar(), 'Cookie settings opens the panel');
  assert.equal(was.doc.activeElement, was.button('decline'), 'focus moves into the panel');
  const cookieWrites = [];
  Object.defineProperty(was.doc, 'cookie', {get: () => '_ga=GA1.1.1; other=1; _fbp=fb.1', set: (v) => cookieWrites.push(v)});
  was.button('decline').fire('click');
  assert.equal(JSON.parse(was.store.get(STORAGE_KEY)).choice, 'decline');
  assert.equal(was.win.location.reloaded, 1);
  assert.ok(cookieWrites.some((c) => c.startsWith('_ga=; Max-Age=0')));
  assert.ok(cookieWrites.some((c) => c.startsWith('_fbp=; Max-Age=0')));
  assert.ok(!cookieWrites.some((c) => c.startsWith('other=')));
  assert.equal(was.doc.activeElement, was.settings(), 'focus returns to Cookie settings');
  const after = makePage({stored: 'decline'});
  assert.equal(run(after), 'decline');
  assert.deepEqual(after.scripts(), []);
});

test('GPC or Do Not Track keeps every tag off, even over a stored choice', () => {
  for (const opts of [{gpc: true}, {dnt: true}, {gpc: true, stored: 'accept'}, {dnt: true, stored: 'accept'}]) {
    const page = makePage(opts);
    assert.equal(run(page), 'gpc');
    assert.equal(page.bar(), undefined);
    assert.deepEqual(page.scripts(), []);
    assert.equal(page.win.gtag, undefined);
    // Cookie settings explains the signal and offers no Accept.
    page.settings().fire('click');
    assert.ok(page.bar());
    assert.equal(page.button('accept'), undefined);
    assert.equal(page.bar().children[0].textContent, 'Your browser is sending a privacy signal, so analytics, session recording, call tracking and ad tools stay off on this site. Privacy policy');
    page.button('close').fire('click');
    assert.equal(page.bar(), undefined);
    assert.deepEqual(page.scripts(), []);
  }
  assert.equal(consentState({config: TEST_CONFIG, storage: {getItem: () => null}, navigator: {globalPrivacyControl: true}}), 'gpc');
  for (const v of ['0', 'unspecified', null]) assert.equal(consentState({config: TEST_CONFIG, storage: {getItem: () => null}, navigator: {doNotTrack: v}}), 'on', 'doNotTrack ' + v);
});

test('intent events: call, apply, booking and lead form, with no form values', () => {
  const page = makePage({stored: 'accept'});
  run(page);
  const link = (href) => { const a = new El('a', page.doc); a.setAttribute('href', href); const span = new El('span', page.doc); a.append(span); page.doc.body.append(a); return span; };
  link('tel:+18018558535').fire('click');
  link('https://summit.my1003app.com/103895/register').fire('click');
  link('/booking-preview/').fire('click');
  link('/about/').fire('click');
  const form = new El('form', page.doc); form.setAttribute('data-lead-form', 'contact');
  const input = new El('input', page.doc); input.setAttribute('value', 'name@example.com'); form.append(input); page.doc.body.append(form);
  form.fire('submit');
  assert.equal(page.win.dataLayer.filter((a) => a[0] === 'event').length, 6, 'a submit alone is not a lead (it may fail validation, or leads may be off)');
  page.track('generate_lead', {form_id: 'contact', email: 'name@example.com', lead_tier: 'partner'});
  const events = page.win.dataLayer.filter((a) => a[0] === 'event').map((a) => [a[1], a[2].send_to]);
  assert.deepEqual(events, [
    ['phone_click', 'G-TEST1234'], ['conversion', 'AW-1234567890/CallLbl1'],
    ['apply_click', 'G-TEST1234'], ['conversion', 'AW-1234567890/ApplyLbl'],
    ['booking_click', 'G-TEST1234'], ['conversion', 'AW-1234567890/BookLbl1'],
    ['generate_lead', 'G-TEST1234'], ['conversion', 'AW-1234567890/LeadLbl1'],
  ]);
  const lead = page.win.dataLayer.find((a) => a[1] === 'generate_lead')[2];
  assert.equal(lead.lead_tier, 'hot', 'the tier comes from the form, never from the caller');
  for (const a of page.win.dataLayer) assert.ok(!JSON.stringify([...a]).includes('example.com'), 'no form value is sent');
  const meta = page.win.fbq.queue.map((a) => [...a]).slice(3);
  assert.deepEqual(meta, Array(4).fill(['track', 'Lead']), 'Meta gets Lead only, with no data');
});

test('ad-free pages load GA4 only', () => {
  const page = makePage({pathname: '/home-plan/', stored: 'accept'});
  run(page);
  assert.deepEqual(page.scripts(), ['https://www.googletagmanager.com/gtag/js?id=G-TEST1234']);
  assert.equal(page.win.fbq, undefined);
  assert.deepEqual(page.win.dataLayer.filter((a) => a[0] === 'config').map((a) => a[1]), ['G-TEST1234']);
});

test('helpers: page address cleaning, link intent, ID checks', () => {
  assert.equal(cleanLocation('https://summithomeloans.com/a/?name=Pat&gclid=abc#top'), 'https://summithomeloans.com/a/?gclid=abc');
  for (const n of ['tel:+18018558535', 'tel:801-855-8535', 'TEL:1-801-855-8535']) assert.equal(intentOfHref(n, TEST_CONFIG, '/utah/layton/'), 'call', n);
  assert.equal(intentOfHref('tel:+18015550123', TEST_CONFIG, '/utah/layton/'), null, 'a utility or city number is not a Summit call');
  assert.equal(intentOfHref('tel:+18015550123', TEST_CONFIG, '/team_member/alan-blood/'), 'call', 'an advisor number is');
  assert.deepEqual(SITE_CONFIG.SUMMIT_TEL, ['+18018558535']);
  for (const [p, type] of [['/team_member/alan-blood/', 'advisor'], ['/about-us/team/', 'advisor'], ['/va-home-loans/', 'loan_page'], ['/utah/', 'guide'], ['/utah/layton/', 'guide'], ['/compare-loan-estimates/', 'guide'], ['/about/', 'other']]) assert.equal(pageType(p), type, p);
  assert.equal(intentOfHref('/learn/', TEST_CONFIG), null);
  assert.deepEqual(ids(TEST_CONFIG).labels.call, 'CallLbl1');
});

test('preview pages never load the bar or any Google or Meta origin', () => {
  const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
  for (const f of walk('dist')) {
    const h = fs.readFileSync(f, 'utf8');
    assert.ok(!LOADS_BAR.test(h), f + ' loads the consent script in preview');
    const csp = (h.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1] || '';
    assert.ok(!THIRD_PARTY.test(csp), f + ' CSP allows an analytics origin in preview');
  }
  assert.ok(!THIRD_PARTY.test(contentSecurityPolicy()), 'default header CSP');
});

test('GTM mode: only gtm.js loads, with consent defaults, blocklist and IDs in summit_config', () => {
  const page = makePage({pathname: '/realtors/'});
  assert.equal(run(page, ALL_CONFIG), 'on');
  assert.deepEqual(page.scripts(), [GTM_SRC + 'GTM-TEST123'], 'no gtag.js or fbevents.js next to GTM; no call tracking for organic visits');
  assert.equal(page.win.fbq, undefined);
  const dl = page.win.dataLayer;
  const consent = dl.filter((a) => a[0] === 'consent').map((a) => a[2]);
  assert.equal(consent.length, 2);
  assert.deepEqual(consent[0].region, DENIED_REGIONS);
  assert.equal(consent[0].analytics_storage, 'denied');
  assert.equal(consent[1].ad_storage, 'granted');
  assert.equal(consent[1].region, undefined);
  assert.deepEqual(dl.find((a) => a['gtm.blocklist'])['gtm.blocklist'], ['html', 'customScripts']);
  assert.deepEqual(dl.find((a) => a['gtm.allowlist'])['gtm.allowlist'], ['google', 'sandboxedScripts'], 'gallery templates run; Custom HTML stays blocked');
  const cfg = dl.find((a) => a.event === 'summit_config').summit_config;
  assert.equal(cfg.clarity_id, 'abcd1234ef');
  assert.equal(cfg.linkedin_id, '1234567', 'LinkedIn on Realtor pages');
  assert.equal(cfg.uet_id, '987654321');
  assert.equal(cfg.page_location, 'https://summithomeloans.com/realtors/?utm_source=fb');
  assert.equal(cfg.page_type, 'realtor');
  assert.ok(dl.findIndex((a) => a.event === 'summit_config') < dl.findIndex((a) => a.event === 'gtm.js'), 'config before gtm.js');
  // Off the LinkedIn paths and on ad-free pages, the ad IDs are blank so their GTM tags don't fire.
  const home = makePage({pathname: '/'}); run(home, ALL_CONFIG);
  assert.equal(home.win.dataLayer.find((a) => a.event === 'summit_config').summit_config.linkedin_id, '');
  const plan = makePage({pathname: '/home-plan/'}); run(plan, ALL_CONFIG);
  const pc = plan.win.dataLayer.find((a) => a.event === 'summit_config').summit_config;
  assert.deepEqual([pc.ads_id, pc.meta_id, pc.uet_id, pc.ad_free, pc.ga4_id, pc.clarity_id], ['', '', '', true, 'G-TEST1234', 'abcd1234ef']);
  assert.match(vendorNames(ALL_CONFIG), /^Google, Microsoft, Meta and LinkedIn$/);
});

test('session recording: Clarity never runs on a page with a form, quote tool or calculator', () => {
  const on = (p) => pageTags(SITE_CONFIG, p).clarity;
  for (const p of ['/', '/index.html', '/mortgage-rates/', '/home-plan/', '/get-started/', '/client-help/', '/realtors/sign-in/']) assert.equal(on(p), false, p);
  for (const p of ['/loan-options/', '/learn/', '/about-us/', '/realtors/']) assert.equal(on(p), true, p);
  // The team page's only field is the roster name search, so it stays on.
  const skip = /^[/](homepage-options|city-creek-examples|rocket-examples)[/]|^[/]about-us[/]team[/]$/;
  const missing = [];
  (function walk(dir, route) {
    for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
      if (e.isDirectory()) walk(dir + '/' + e.name, route + e.name + '/');
      else if (e.name === 'index.html' && !skip.test(route) && on(route)
        && /<(form|input|select|textarea)[ >]|data-lead-/.test(fs.readFileSync(dir + '/' + e.name, 'utf8'))) missing.push(route);
    }
  })('dist', '/');
  assert.deepEqual(missing, [], 'add these to CLARITY_OFF_PATHS');
  const page = makePage({pathname: '/mortgage-rates/'}); run(page, SITE_CONFIG);
  assert.equal(page.win.dataLayer.find((a) => a.event === 'summit_config').summit_config.clarity_id, '');
});

test('session recording: forms and tool results are masked when Clarity is on', () => {
  const page = makePage();
  const form = new El('form', page.doc); page.doc.body.append(form);
  run(page, ALL_CONFIG);
  assert.equal(form.getAttribute('data-clarity-mask'), 'true');
  const off = makePage();
  const f2 = new El('form', off.doc); off.doc.body.append(f2);
  run(off, {...ALL_CONFIG, CLARITY_ID: ''});
  assert.equal(f2.getAttribute('data-clarity-mask'), null);
  for (const s of ['form', '#summit-quote-wizard', '.qw-result', '.plan-result', '.budget-results', '[data-lead-email-me]', '[data-lead-email-comparison]'])
    assert.ok(CLARITY_MASK.split(', ').includes(s), s + ' is masked');
  assert.ok(!/data-clarity-unmask/.test(fs.readFileSync('dist/consent.mjs', 'utf8')), 'no unmasking anywhere');
});

test('GPC, Do Not Track and opt-out keep every tool off, GTM and call tracking included', () => {
  for (const opts of [{gpc: true}, {dnt: true}, {stored: 'decline'}, {gpc: true, stored: 'accept'}]) {
    const page = makePage({pathname: '/realtors/', search: '?gclid=abc&utm_medium=cpc', ...opts});
    assert.notEqual(run(page, ALL_CONFIG), 'on');
    assert.deepEqual(page.scripts(), []);
    assert.equal(page.win.dataLayer, undefined, 'no dataLayer at all');
    page.track('generate_lead', {form_id: 'contact'});
    assert.equal(page.win.dataLayer, undefined, 'events are not even queued');
    assert.equal(page.session.has(PAID_KEY), false, 'nothing remembered about the visit');
  }
});

test('Turn off clears the new tools cookies too', () => {
  const page = makePage();
  run(page, ALL_CONFIG);
  const writes = [];
  Object.defineProperty(page.doc, 'cookie', {get: () => '_clck=1; _clsk=1; _uetsid=1; _uetvid=1; li_fat_id=1; _lfa=1; hl_dni_session=1; _gcl_au=1; keep=1', set: (v) => writes.push(v)});
  page.session.set(PAID_KEY, '1');
  page.settings().fire('click');
  page.button('decline').fire('click');
  for (const n of ['_clck', '_clsk', '_uetsid', '_uetvid', 'li_fat_id', '_lfa', 'hl_dni_session', '_gcl_au']) assert.ok(writes.some((c) => c.startsWith(n + '=; Max-Age=0')), n);
  assert.ok(!writes.some((c) => c.startsWith('keep=')));
  assert.equal(page.session.has(PAID_KEY), false);
  assert.equal(page.win.location.reloaded, 1);
});

test('call tracking: paid visits only, never on licensing and policy pages', () => {
  const paid = makePage({search: '?utm_source=google&utm_medium=cpc'});
  run(paid, ALL_CONFIG);
  assert.ok(paid.scripts().includes('https://calls.example.com/dni.js'));
  assert.equal(paid.session.get(PAID_KEY), '1');
  const later = makePage({pathname: '/buy/', search: '', paidFlag: true});
  run(later, ALL_CONFIG);
  assert.ok(later.scripts().includes('https://calls.example.com/dni.js'), 'same tab, later page');
  for (const pathname of ['/licensing/', '/privacy-policy/', '/disclosures/', '/terms-and-conditions/']) {
    const p = makePage({pathname, search: '?gclid=abc'});
    run(p, ALL_CONFIG);
    assert.ok(!p.scripts().some((s) => s.includes('calls.example')), pathname);
  }
  const organic = makePage({search: '?utm_source=google&utm_medium=organic'});
  run(organic, ALL_CONFIG);
  assert.ok(!organic.scripts().some((s) => s.includes('calls.example')));
  assert.equal(isPaidVisit('?fbclid=x', null), true);
  assert.equal(isPaidVisit('?utm_medium=email', {getItem: () => null, setItem() {}}), false);
});

test('dataLayer: allowlisted events only, never form values', () => {
  const page = makePage();
  run(page, ALL_CONFIG);
  const before = page.win.dataLayer.length;
  page.track('generate_lead', {form_id: 'newsletter', email: 'name@example.com', phone: '8015550123', firstName: 'Pat'});
  page.track('form_error', {form_id: 'contact', error_count: 2, error_fields: 'email,phone'});
  page.track('form_error', {form_id: 'contact', error_fields: 'name@example.com'});
  page.track('quote_complete', {purpose: 'purchase', loan_count: 2, tool_location: 'rates', price: 450000, zip: '84037'});
  page.track('file_download', {file_name: '8015550123'});
  page.track('made_up_event', {x: 1});
  page.track('generate_lead', {form_id: 'not_a_form'});
  page.track('video_play', {video_id: 'dQw4w9WgXcQ'});
  const raw = page.win.dataLayer.slice(before);
  // GTM remembers old values, so each push resets the parameters it doesn't carry.
  assert.ok(Object.hasOwn(raw[3], 'form_id') && raw[3].form_id === undefined, 'the last form does not carry over to the next event');
  assert.ok(Object.hasOwn(raw[3], 'lead_tier') && raw[3].lead_tier === undefined);
  const pushed = raw.map((e) => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined)));
  assert.deepEqual(pushed.map((e) => e.event), ['generate_lead', 'form_error', 'form_error', 'quote_complete', 'file_download', 'video_play']);
  assert.deepEqual(pushed[0], {event: 'generate_lead', form_id: 'newsletter', lead_tier: 'nurture', page_type: 'home'});
  assert.deepEqual(pushed[1], {event: 'form_error', form_id: 'contact', error_count: 2, error_fields: 'email,phone', page_type: 'home'});
  assert.equal(pushed[2].error_fields, undefined, 'a value in place of a field name is dropped');
  assert.deepEqual(Object.keys(pushed[3]).sort(), ['event', 'loan_count', 'page_type', 'purpose', 'tool_location']);
  assert.equal(pushed[4].file_name, undefined, 'phone-shaped slugs are dropped');
  const all = JSON.stringify(page.win.dataLayer.map((a) => (a && a.length !== undefined && typeof a !== 'string' ? [...a] : a)));
  for (const bad of ['example.com', '8015550123', 'Pat', '450000', '84037']) assert.ok(!all.includes(bad), bad + ' reached the dataLayer');
  // Unit checks on the allowlist.
  assert.equal(cleanEvent('generate_lead', {}), null);
  assert.deepEqual(cleanEvent('phone_click', {click_location: 'footer', number: '8018558535'}), {click_location: 'footer'});
  assert.deepEqual(cleanEvent('quote_step', {step: 9, purpose: 'cash-out'}), {});
});

test('lead-capture counts a lead only after the server accepts it', () => {
  const src = fs.readFileSync('dist/lead-capture.mjs', 'utf8');
  const ok = src.indexOf('if (res.ok && data.ok)');
  const lead = src.indexOf("track('generate_lead'");
  assert.ok(ok > 0 && lead > ok, 'generate_lead sits inside the server-accepted branch');
  assert.equal(src.split("track('generate_lead'").length, 2, 'one place only');
  assert.ok(!/track\([^)]*payload\.values\.(email|phone|firstName|lastName|zip|price|funds|message)/.test(src), 'no typed values');
  assert.ok(!/addEventListener\('submit'/.test(fs.readFileSync('dist/consent.mjs', 'utf8')), 'consent.mjs no longer counts submits');
});

test('Cookie settings text names only the tools and purposes that are on (legal review T8)', () => {
  const ga4 = {GA4_ID: 'G-TEST1234'};
  assert.equal(panelText(ga4), 'We use Google tools to count visits. They never receive what you type into a form. ');
  assert.ok(!/ads|recording|how our pages/.test(panelText(ga4)), 'GA4 alone: no ads, no recording');
  const page = makePage();
  run(page, ga4);
  page.settings().fire('click');
  assert.equal(page.bar().children[0].textContent, 'We use Google tools to count visits. They never receive what you type into a form. Privacy policy');
  const clarity = {GA4_ID: 'G-TEST1234', GTM_ID: 'GTM-TEST123', CLARITY_ID: 'abcd1234ef'};
  assert.equal(panelText(clarity), 'We use Google and Microsoft tools to count visits and see how our pages are used. They never receive what you type into a form. ');
  assert.equal(panelText(ALL_CONFIG), 'We use Google, Microsoft, Meta and LinkedIn tools to count visits, see how our pages are used and measure our ads. They never receive what you type into a form. ');
  const off = makePage({stored: 'decline'});
  run(off, ga4);
  off.settings().fire('click');
  assert.match(off.bar().children[0].textContent, /They’re off in this browser\. Privacy policy$/);
});

// ---- Production build ----
fs.mkdirSync('build', {recursive: true}); // the build only writes inside the project
const tmp = fs.mkdtempSync(path.join('build', 'test-consent-'));
test.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
const cspOf = (h) => (h.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1];
const build = (name, configText) => {
  const out = path.join(tmp, name);
  const args = ['tools/build-production.mjs', out, '--test-copy'];
  if (configText) { const c = path.join(tmp, name + '-config.mjs'); fs.writeFileSync(c, configText); args.push('--analytics-config=' + c); }
  execFileSync(process.execPath, args, {encoding: 'utf8'});
  return (f) => fs.readFileSync(path.join(out, f), 'utf8');
};

test('build with empty IDs: every page CSP and _headers unchanged, no consent script', () => {
  const read = build('off', "export const GA4_ID = ''; export const GTM_ID = ''; export const GOOGLE_ADS_ID = ''; export const META_PIXEL_ID = ''; export const GOOGLE_ADS_LABELS = {}; export const CLARITY_ID = ''; export const LINKEDIN_PARTNER_ID = ''; export const LINKEDIN_CONVERSIONS = {}; export const LINKEDIN_PATHS = ['/realtors/']; export const MS_UET_ID = ''; export const CALL_TRACKING_SRC = ''; export const CALL_TRACKING_OFF_PATHS = []; export const AD_FREE_PATHS = []; export const APPLY_LINKS = []; export const BOOKING_LINKS = [];");
  for (const r of ['index.html', 'about/index.html', 'home-plan/index.html', 'privacy-policy/index.html', 'realtors/index.html', 'licensing/index.html', 'refinance/index.html', 'buyer-resources/index.html']) {
    const built = read(r);
    const src = fs.readFileSync(path.join('dist', r), 'utf8');
    // Form pages gain only 'self' for connect-src and form-action (lead posts to /api/lead).
    const withBoth = (csp) => ['connect-src', 'form-action'].reduce((c, k) => (c.includes(k + ' ') ? c : `${c}; ${k} 'none'`), csp);
    const addSelf = (csp) => withBoth(csp).split(';').map((x) => x.trim()).filter(Boolean).map((x) => {
      const [k, ...v] = x.split(/\s+/);
      if (!['connect-src', 'form-action'].includes(k) || v.includes("'self'")) return x;
      return [k, ...v.filter((t) => t !== "'none'"), "'self'"].join(' ');
    }).join('; ');
    const expected = hasLeadForm(src) ? addSelf(cspOf(src)) : cspOf(src);
    assert.equal(cspOf(built), expected, r + ' CSP changed beyond the lead-form allowance');
    assert.ok(!LOADS_BAR.test(built), r);
  }
  assert.ok(!THIRD_PARTY.test(read('_headers')));
  // lead-capture.mjs builds the "Email it to me" forms on these two pages, so there is no <form> in the HTML.
  for (const r of ['refinance/index.html', 'buyer-resources/index.html']) {
    assert.match(read(r), /data-lead-email-me=/, r);
    assert.match(cspOf(read(r)), /connect-src 'self'/, r);
    assert.match(cspOf(read(r)), /form-action 'self'/, r);
  }
});

test('build with IDs: consent script on every page, origins only where needed, CSP still strict', () => {
  const cfg = Object.entries(TEST_CONFIG).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n');
  const read = build('on', cfg);
  assert.match(read('privacy-policy/index.html'), LOADS_BAR, 'a page that only mentions the script still gets it');
  // Cookie settings must be able to run on every page, 404.html included.
  const all = fs.readdirSync(path.join(tmp, 'on'), {recursive: true}).filter((f) => f === '404.html' || path.basename(f) === 'index.html');
  assert.ok(all.includes('404.html') && all.length > 100);
  for (const f of all) {
    assert.match(read(f), LOADS_BAR, f);
    assert.match(cspOf(read(f)), /script-src [^;]*'self'/, f + ' blocks its own scripts');
  }
  const home = read('index.html');
  assert.match(home, /<script type="module" src="\/consent\.mjs"><\/script>/);
  assert.match(home, /<link rel="stylesheet" href="\/consent\.css">/);
  const d = Object.fromEntries(cspOf(home).split(';').map((x) => x.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  for (const s of ANALYTICS_SOURCES.meta['script-src']) assert.ok(d['script-src'].includes(s));
  assert.ok(d['connect-src'].includes('https://*.google-analytics.com'));
  assert.ok(!d['connect-src'].includes("'none'"), "'none' is dropped when a source is added");
  assert.deepEqual(d['default-src'], ["'none'"]);
  assert.deepEqual(d['style-src'], ["'self'"], 'style-src unchanged');
  assert.ok(!/unsafe-|\s\*\s|https:\s|data:|blob:/.test(cspOf(home)));
  const plan = cspOf(read('home-plan/index.html'));
  assert.ok(plan.includes('googletagmanager'), 'GA4 on ad-free pages');
  assert.ok(!/facebook|doubleclick|googleadservices/.test(plan), 'no ad origins on ad-free pages');
  assert.match(read('_headers'), /script-src 'self' https:\/\/www\.googletagmanager\.com/);
});

test('build with every tool on: each page gets only its own tools origins, CSP still strict', () => {
  const cfg = Object.entries(ALL_CONFIG).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n');
  const read = build('all', cfg);
  const dirs = (h) => Object.fromEntries(cspOf(h).split(';').map((x) => x.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  const home = dirs(read('index.html'));
  assert.ok(home['script-src'].includes('https://www.clarity.ms'), 'Clarity');
  assert.ok(home['script-src'].includes('https://bat.bing.com'), 'UET');
  assert.ok(home['script-src'].includes('https://calls.example.com'), 'call tracking');
  assert.ok(!home['script-src'].includes('https://snap.licdn.com'), 'no LinkedIn off Realtor pages');
  assert.ok(!home['script-src'].includes('https://tagmanager.google.com'), 'no GTM preview origins by default');
  assert.ok(dirs(read('realtors/index.html'))['script-src'].includes('https://snap.licdn.com'), 'LinkedIn on Realtor pages');
  const lic = dirs(read('licensing/index.html'));
  assert.ok(!lic['script-src'].includes('https://calls.example.com'), 'no call tracking on licensing');
  const plan = cspOf(read('home-plan/index.html'));
  assert.ok(!/bat\.bing|facebook|doubleclick|licdn/.test(plan), 'ad-free page');
  assert.ok(/clarity\.ms/.test(plan), 'Clarity is not an ad tag');
  for (const f of ['index.html', 'realtors/index.html', 'licensing/index.html']) {
    const c = cspOf(read(f));
    assert.ok(!/unsafe-|\s\*\s|https:\s|data:|blob:/.test(c), f + ' CSP loosened');
    assert.deepEqual(dirs(read(f))['style-src'], ["'self'"]);
  }
  const headers = read('_headers');
  assert.match(headers, /snap\.licdn\.com/, '_headers carries the union');
  assert.match(headers, /calls\.example\.com/);
});

test('build with forms on: every page records the first visit page, and can run the script', () => {
  const out = path.join(tmp, 'leads');
  buildSite({out, testCopy: true, leads: true});
  for (const f of ['learn/utah-closing-costs/index.html', 'utah/layton/index.html', 'get-started/index.html', 'rate-assumptions/index.html', 'refinance/index.html', 'index.html', '404.html']) {
    const h = fs.readFileSync(path.join(out, f), 'utf8');
    assert.equal(h.split('src="/lead-capture.mjs"').length, 2, f + ' loads lead-capture.mjs once');
    assert.match(cspOf(h), /script-src [^;]*'self'/, f);
  }
  buildSite({out, testCopy: true, leads: false});
  assert.ok(!fs.readFileSync(path.join(out, 'utah/layton/index.html'), 'utf8').includes('lead-capture.mjs'), 'nothing added while forms are off');
});

test('GTM container file: up to date, GA4 only, no custom code', () => {
  const file = JSON.parse(fs.readFileSync(GTM_FILE, 'utf8'));
  assert.deepEqual(file, container(), 'run node tools/analytics/build-gtm-container.mjs');
  const v = file.containerVersion;
  assert.deepEqual(v.tag.map((t) => t.type), ['googtag', 'gaawe']);
  for (const t of v.tag) assert.equal(t.consentSettings.consentStatus, 'NEEDED', t.name + ' waits for analytics consent');
  assert.ok(v.variable.every((x) => x.type === 'v'), 'data layer variables only');
  const names = new Set([...v.variable.map((x) => x.name), 'Event', '_event']);
  for (const [, n] of JSON.stringify([v.tag, v.trigger]).matchAll(/{{([^}]+)}}/g)) assert.ok(names.has(n), n + ' is defined');
});
