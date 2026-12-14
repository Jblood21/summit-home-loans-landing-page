// The only place analytics, ad tags, session recording and call tracking are loaded, and the footer
// "Cookie settings" opt-out. Setup and switch-on: docs/analytics-setup.md. IDs: dist/analytics-config.mjs.
// Tag plan: docs/analytics/tag-plan.md. Legal conditions: docs/compliance/tracking-legal-review.md.
//
// - With every ID empty, nothing happens: no footer link, nothing loads.
// - Alan's decision 2026-12-09 (docs/alan-decisions.md, the City Creek method): tags load when the page opens,
//   with no banner. Disclosure and opt-out live in the privacy policy and the footer "Cookie settings" link.
// - A browser Global Privacy Control or Do Not Track signal, or "Turn off" in Cookie settings, keeps every tool off: GTM, GA4,
//   Google Ads, Meta, Clarity, LinkedIn, Microsoft UET and the call-tracking number swap.
// - The opt-out is kept in this browser (localStorage). Turning off clears every tool's cookies and reloads.
// - Each tool loads only when its own ID is set and the state is 'on'.
//   GTM_ID set: only GTM loads; it holds every vendor tag and reads the IDs from summit_config in the dataLayer.
//   GTM_ID empty: GA4, Google Ads and Meta load directly, as before; Clarity, LinkedIn and UET stay off.
// - Site code reports events only through dist/track.mjs; every event and parameter is checked against the
//   allowlist below. No field values, names, emails, phone numbers, ZIPs, prices or loan amounts are ever sent.
// - Meta: PageView and Lead only, no advanced matching (Housing / credit special category).
// tools/build-production.mjs adds this script, and only the CSP origins of the tools that run on each page.
import * as SITE_CONFIG from './analytics-config.mjs';
import {TRACK_EVENT, LEAD_TIER} from './track.mjs';

export const STORAGE_KEY = 'summit-consent';
export const PAID_KEY = 'summit.paidVisit.v1';
export const GTAG_SRC = 'https://www.googletagmanager.com/gtag/js?id=';
export const GTM_SRC = 'https://www.googletagmanager.com/gtm.js?id=';
export const META_SRC = 'https://connect.facebook.net/en_US/fbevents.js';
// URL parameters kept in the page address sent to Google; everything else (and the #fragment) is dropped.
const KEEP_PARAMS = /^(utm_(source|medium|campaign|term|content)|gclid|gbraid|wbraid)$/;
// First-party cookies of every tool, cleared on "Turn off". Third-party cookies (LinkedIn bcookie, Microsoft MUID)
// can't be cleared from the page; the reload stops them being refreshed.
export const TAG_COOKIES = /^(_ga|_gid|_gat|_gcl|_dc_gtm|_fbp|_fbc|_clck|_clsk|_uetsid|_uetvid|_uetmsclkid|li_fat_id|_lfa|li_sugr)/;
// A visit from a paid ad: an ad click ID, or a paid utm_medium. Only then does call tracking swap the number.
const PAID_CLICK_IDS = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid', 'li_fat_id'];
const PAID_MEDIUM = /^(cpc|ppc|paid|paid[_-]?search|paid[_-]?social|display|cpm)$/i;
// Google consent mode: no banner exists for these visitors, so ad and analytics storage default to denied
// (EEA, UK, Switzerland). Everyone else: granted, the City Creek method.
export const DENIED_REGIONS = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT',
  'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];
// Second guard for session recording (Clarity Strict masking already hides all text and inputs).
export const CLARITY_MASK = 'form, [data-lead-email-me], [data-lead-email-comparison], #summit-quote-wizard, .qw-result, .plan-result, .budget-results';
const LABEL_KEYS = ['call', 'apply', 'booking', 'lead', 'nurture', 'quote', 'partner'];
const LINKEDIN_KEYS = ['partner_signup', 'event_rsvp', 'training_download'];

// ---- Pure helpers (tested in tools/tests/consent.test.mjs) ----
const https = (v) => {
  try {
    const u = new URL(v || '');
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
  } catch { return ''; }
};
export function ids(config) {
  const label = (v) => (/^[\w-]{4,40}$/.test(v || '') ? v : '');
  const num = (v, min = 4) => (new RegExp(`^\\d{${min},20}$`).test(v || '') ? v : '');
  const labels = config.GOOGLE_ADS_LABELS || {};
  const li = config.LINKEDIN_CONVERSIONS || {};
  return {
    ga4: /^G-[A-Z0-9]{4,20}$/.test(config.GA4_ID || '') ? config.GA4_ID : '',
    gtm: /^GTM-[A-Z0-9]{4,12}$/.test(config.GTM_ID || '') ? config.GTM_ID : '',
    ads: /^AW-\d{6,15}$/.test(config.GOOGLE_ADS_ID || '') ? config.GOOGLE_ADS_ID : '',
    labels: Object.fromEntries(LABEL_KEYS.map((k) => [k, label(labels[k])])),
    meta: num(config.META_PIXEL_ID, 8),
    clarity: /^[a-z0-9]{6,20}$/i.test(config.CLARITY_ID || '') ? config.CLARITY_ID : '',
    linkedin: num(config.LINKEDIN_PARTNER_ID),
    linkedinConversions: Object.fromEntries(LINKEDIN_KEYS.map((k) => [k, num(li[k])])),
    uet: num(config.MS_UET_ID),
    callTracking: https(config.CALL_TRACKING_SRC),
  };
}
// Clarity, LinkedIn and UET load only through GTM, so on their own they switch nothing on.
export const anyId = (i) => !!(i.ga4 || i.gtm || i.ads || i.meta || i.callTracking);

const onPaths = (pathname, list) => (list || []).some((p) => pathname.startsWith(p));
// Clarity's list includes the home page, and '/' as a prefix would match every page.
const clarityOff = (pathname, list) => (list || []).some((p) => (p === '/' ? ['/', '/spa/index.html'].includes(pathname) : pathname.startsWith(p)));
export const isAdFree = (pathname, config) => onPaths(pathname, config.AD_FREE_PATHS);

// Which tools may run on one page. The build uses the same answer for that page's CSP.
export function pageTags(config, pathname) {
  const i = ids(config);
  const adFree = isAdFree(pathname, config);
  return {
    adFree,
    gtm: !!i.gtm,
    ga4: !!i.ga4,
    ads: !adFree && !!i.ads,
    meta: !adFree && !!i.meta,
    clarity: !!(i.gtm && i.clarity) && !clarityOff(pathname, config.CLARITY_OFF_PATHS),
    linkedin: !!(i.gtm && i.linkedin && !adFree && onPaths(pathname, config.LINKEDIN_PATHS)),
    uet: !!(i.gtm && i.uet && !adFree),
    callTracking: i.callTracking && !onPaths(pathname, config.CALL_TRACKING_OFF_PATHS) ? i.callTracking : '',
  };
}

export function readChoice(storage) {
  try {
    const v = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    return v && (v.choice === 'accept' || v.choice === 'decline') ? v.choice : null;
  } catch { return null; }
}

// 'off' (no IDs), 'gpc' (Global Privacy Control or Do Not Track: tags stay off), 'decline' (opted out) or 'on' (the default).
export function consentState({config, storage, navigator}) {
  if (!anyId(ids(config))) return 'off';
  if (navigator && (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1')) return 'gpc';
  return readChoice(storage) === 'decline' ? 'decline' : 'on';
}

export function cleanLocation(href) {
  const u = new URL(href);
  const kept = [...u.searchParams].filter(([k]) => KEEP_PARAMS.test(k));
  u.search = kept.length ? '?' + new URLSearchParams(kept).toString() : '';
  u.hash = '';
  return u.toString();
}

// True when this visit came from a paid ad. Remembered for the tab (sessionStorage, the flag '1' only).
export function isPaidVisit(search, storage) {
  let paid = false;
  try {
    const p = new URLSearchParams(search || '');
    paid = PAID_CLICK_IDS.some((k) => p.get(k)) || PAID_MEDIUM.test(p.get('utm_medium') || '');
    if (paid) storage && storage.setItem(PAID_KEY, '1');
    else paid = !!storage && storage.getItem(PAID_KEY) === '1';
  } catch { /* storage blocked: this page only */ }
  return paid;
}

export function pageType(pathname) {
  const p = pathname || '/';
  if (p === '/') return 'home';
  const rules = [
    [/^\/mortgage-rates\//, 'rates'], [/^\/home-plan\//, 'home_plan'], [/^\/realtors\//, 'realtor'],
    [/^\/(about-us\/team|team_member)\//, 'advisor'],
    [/^\/(learn|utah|home-buying-guide|buyer-resources|buyer-prep|first-time-buyers|compare-loan-estimates)\//, 'guide'],
    [/^\/(privacy-policy|terms-and-conditions|disclosures|licensing|accessibility|document-retention)\//, 'policy'],
    [/^\/(buy|refinance|invest|reverse-mortgage|loan-options|mortgage-loans|va-home-loans|buy-before-you-sell|quote-review|affordability|get-started)\//, 'loan_page'],
  ];
  for (const [re, type] of rules) if (re.test(p)) return type;
  return 'other';
}

// What a click means: 'call', 'apply', 'booking' or null. Reads only the link's address. A call is a tap on one of
// Summit's numbers (SUMMIT_TEL) or on any number on a team profile, never a utility's or a regulator's.
const telDigits = (v) => String(v).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
export function intentOfHref(href, config, pathname = '/') {
  if (!href) return null;
  if (/^tel:/i.test(href)) {
    return /^\/team_member\//.test(pathname) || (config.SUMMIT_TEL || []).some((n) => telDigits(n) === telDigits(href)) ? 'call' : null;
  }
  if ((config.APPLY_LINKS || []).some((s) => href.includes(s))) return 'apply';
  if ((config.BOOKING_LINKS || []).some((s) => href.includes(s))) return 'booking';
  return null;
}

// ---- Event allowlist (tag-plan.md section 4). Unknown events and parameters are dropped. ----
const noLongNumber = (v) => !/\d{7,}/.test(v); // nothing shaped like a phone or account number
const oneOf = (...list) => (v) => (list.includes(v) ? v : undefined);
const slug = (v) => (typeof v === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(v) && noLongNumber(v) ? v : undefined);
const int = (min, max) => (v) => (Number.isInteger(v) && v >= min && v <= max ? v : undefined);
const fieldNames = (v) => (typeof v === 'string' && /^[a-zA-Z_]{1,30}(,[a-zA-Z_]{1,30}){0,19}$/.test(v) ? v : undefined);
const videoId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{11}$/.test(v) && noLongNumber(v) ? v : undefined);
const formId = (v) => (Object.hasOwn(LEAD_TIER, v) || v === 'quote_upload' ? v : undefined);
const where = oneOf('header', 'footer', 'main', 'form_status', 'advisor');
const purpose = oneOf('purchase', 'refinance');
const tool = oneOf('rates', 'home');
const section = oneOf('plan', 'cash', 'budget', 'payment');
export const EVENT_PARAMS = {
  phone_click: {click_location: where, advisor_slug: slug},
  apply_click: {click_location: where},
  booking_click: {click_location: where, advisor_slug: slug},
  booking_complete: {advisor_slug: slug},
  email_click: {click_location: where},
  generate_lead: {form_id: formId, asset: slug, event_slug: slug, training_slug: slug},
  form_start: {form_id: formId},
  form_error: {form_id: formId, error_count: int(0, 50), error_fields: fieldNames},
  form_send_failed: {form_id: formId},
  quote_step: {step: int(1, 3), purpose, tool_location: tool},
  quote_complete: {purpose, loan_count: int(1, 3), tool_location: tool},
  quote_pdf_download: {purpose, tool_location: tool},
  home_plan_calculate: {plan_section: section},
  home_plan_print: {plan_section: section},
  file_download: {file_name: slug},
  video_play: {video_id: videoId},
};
// Returns the allowed parameters, or null for an unknown event or a lead without a known form.
export function cleanEvent(name, params) {
  const spec = Object.hasOwn(EVENT_PARAMS, name) ? EVENT_PARAMS[name] : null;
  if (!spec) return null;
  const out = {};
  for (const [k, check] of Object.entries(spec)) {
    if (params && Object.hasOwn(params, k)) {
      const v = check(params[k]);
      if (v !== undefined) out[k] = v;
    }
  }
  if (name === 'generate_lead') {
    if (!out.form_id) return null;
    out.lead_tier = LEAD_TIER[out.form_id] || 'hot'; // set here, never trusted from the caller
  }
  return out;
}

// Direct mode (no GTM): which Google Ads label and whether Meta gets "Lead".
const TIER_LABEL = {hot: 'lead', nurture: 'nurture', partner: 'partner'};
export function adsLabelKey(name, p) {
  if (name === 'phone_click') return 'call';
  if (name === 'apply_click') return 'apply';
  if (name === 'booking_click' || name === 'booking_complete') return 'booking';
  if (name === 'generate_lead') return TIER_LABEL[p.lead_tier] || null;
  if (name === 'quote_complete') return 'quote';
  return null;
}
const metaLead = (name, p) => ['phone_click', 'apply_click', 'booking_click'].includes(name)
  || (name === 'generate_lead' && (p.lead_tier === 'hot' || p.lead_tier === 'nurture'));

// ---- Tags (run unless the visitor opted out or sends a privacy signal) ----
const INTENT_EVENT = {call: 'phone_click', apply: 'apply_click', booking: 'booking_click'};

export function loadTags({config, window: win, document: doc}) {
  const i = ids(config);
  const path = win.location.pathname;
  const t = pageTags(config, path);
  const page = cleanLocation(win.location.href);
  const type = pageType(path);
  const addScript = (src) => {
    const s = doc.createElement('script');
    s.async = true;
    s.src = src;
    doc.head.append(s);
  };
  let send = () => {};

  if (t.gtm) {
    win.dataLayer = win.dataLayer || [];
    const gtag = function gtag() { win.dataLayer.push(arguments); }; // the arguments object, as Google requires
    const denied = {ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied'};
    gtag('consent', 'default', {...denied, region: DENIED_REGIONS});
    gtag('consent', 'default', {ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted',
      analytics_storage: 'granted', functionality_storage: 'granted', security_storage: 'granted'});
    // No Custom HTML tags, no Custom JS variables. That block also stops gallery templates (Clarity) unless they are
    // allowed by name: 'sandboxedScripts' is GTM's class for them, 'google' covers Google's own tags and variables.
    win.dataLayer.push({'gtm.allowlist': ['google', 'sandboxedScripts'], 'gtm.blocklist': ['html', 'customScripts']});
    win.dataLayer.push({event: 'summit_config', summit_config: {
      ga4_id: i.ga4,
      ads_id: t.ads ? i.ads : '',
      ads_labels: t.ads ? i.labels : {},
      meta_id: t.meta ? i.meta : '',
      clarity_id: t.clarity ? i.clarity : '',
      linkedin_id: t.linkedin ? i.linkedin : '',
      linkedin_conversions: t.linkedin ? i.linkedinConversions : {},
      uet_id: t.uet ? i.uet : '',
      ad_free: t.adFree,
      page_location: page,
      page_type: type,
    }});
    win.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
    addScript(GTM_SRC + encodeURIComponent(i.gtm));
    // GTM keeps old dataLayer values, so every parameter this event doesn't have is reset.
    const reset = Object.fromEntries([...Object.values(EVENT_PARAMS).flatMap((o) => Object.keys(o)), 'lead_tier'].map((k) => [k, undefined]));
    send = (name, p) => win.dataLayer.push({event: name, ...reset, ...p, page_type: type});
    if (t.clarity && doc.querySelectorAll) {
      for (const n of doc.querySelectorAll(CLARITY_MASK)) n.setAttribute('data-clarity-mask', 'true');
      if (path.startsWith('/client-help/')) for (const n of doc.querySelectorAll('main')) n.setAttribute('data-clarity-mask', 'true');
    }
  } else {
    const senders = [];
    if (i.ga4 || t.ads) {
      win.dataLayer = win.dataLayer || [];
      win.gtag = function gtag() { win.dataLayer.push(arguments); }; // gtag.js needs the arguments object
      win.gtag('js', new Date());
      // Aggregate only: no Google signals, no ad personalization from analytics.
      if (i.ga4) win.gtag('config', i.ga4, {page_location: page, allow_google_signals: false, allow_ad_personalization_signals: false});
      if (t.ads) win.gtag('config', i.ads, {page_location: page});
      addScript(GTAG_SRC + encodeURIComponent(i.ga4 || i.ads));
      senders.push((name, p) => {
        if (i.ga4) win.gtag('event', name, {...p, page_type: type, send_to: i.ga4});
        const key = t.ads ? adsLabelKey(name, p) : null;
        if (key && i.labels[key]) win.gtag('event', 'conversion', {send_to: i.ads + '/' + i.labels[key]});
      });
    }
    if (t.meta) {
      const fbq = function fbq() { fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
      Object.assign(fbq, {push: fbq, loaded: true, version: '2.0', queue: []});
      win.fbq = fbq;
      if (!win._fbq) win._fbq = fbq;
      fbq('set', 'autoConfig', false, i.meta); // no automatic button and page-data collection
      fbq('init', i.meta);                     // no user data argument: no advanced matching
      fbq('track', 'PageView');
      addScript(META_SRC);
      senders.push((name, p) => { if (metaLead(name, p)) fbq('track', 'Lead'); });
    }
    send = (name, p) => { for (const f of senders) f(name, p); };
  }

  // Call tracking: only for visitors from a paid ad, never on the licensing and policy pages.
  let calls = false;
  if (t.callTracking) {
    let session = null;
    try { session = win.sessionStorage; } catch { session = null; }
    if (isPaidVisit(win.location.search, session)) { addScript(t.callTracking); calls = true; }
  }

  const emit = (name, params) => {
    const p = cleanEvent(name, params);
    if (p) send(name, p);
  };
  const near = (node, sel) => (node.closest ? node.closest(sel) : null);
  doc.addEventListener('click', (e) => {
    const target = e.target;
    if (!target || !target.closest) return;
    const a = target.closest('a[href]');
    if (a) {
      const href = a.getAttribute('href') || '';
      const where = near(a, 'header') ? 'header' : near(a, 'footer') ? 'footer' : near(a, '.lead-status') ? 'form_status' : 'main';
      const advisor = near(a, '[data-advisor]');
      const extra = advisor ? {advisor_slug: advisor.getAttribute('data-advisor')} : {};
      const intent = intentOfHref(href, config, path);
      if (intent) emit(INTENT_EVENT[intent], {click_location: where, ...extra});
      else if (/^mailto:/i.test(href)) emit('email_click', {click_location: where});
      else if (/^\/downloads\//.test(href)) emit('file_download', {file_name: href.split(/[?#]/)[0].split('/').pop().replace(/\.[a-z0-9]+$/i, '')});
    }
    if (near(target, '#print, #plan-print-summary, #plan-print-handoff')) emit('home_plan_print', {plan_section: 'plan'});
    const video = near(target, '.home-video[data-video-id]');
    if (video && near(target, '.home-video-thumb')) emit('video_play', {video_id: video.getAttribute('data-video-id')});
  }, true);
  // Events from site code (dist/track.mjs). Leads arrive here only after the server accepted the form.
  doc.addEventListener(TRACK_EVENT, (e) => {
    const d = (e && e.detail) || {};
    emit(d.name, d.params);
  });
  return {...t, ga4: i.ga4, ads: t.ads ? i.ads : '', meta: t.meta ? i.meta : '', calls};
}

// ---- Footer "Cookie settings" panel ----
function el(doc, tag, attrs = {}, text) {
  const n = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text) n.textContent = text;
  return n;
}

export function clearTagCookies(doc, host, extraPrefix = '') {
  const names = (doc.cookie || '').split(';').map((c) => c.split('=')[0].trim())
    .filter((n) => n && (TAG_COOKIES.test(n) || (extraPrefix && n.startsWith(extraPrefix))));
  const domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
  for (const n of names) for (const d of domains) doc.cookie = `${n}=; Max-Age=0; path=/${d ? '; domain=' + d : ''}`;
}

// Company names for the Cookie settings text, from the tools that are switched on.
export function vendorNames(config) {
  const i = ids(config);
  const names = [];
  if (i.ga4 || i.gtm || i.ads) names.push('Google');
  if (i.gtm && (i.clarity || i.uet)) names.push('Microsoft');
  if (i.meta) names.push('Meta');
  if (i.gtm && i.linkedin) names.push('LinkedIn');
  return joinList(names);
}
const joinList = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');

// What the switched-on tools do, for the same text (legal review T8, 2026-12-09): only purposes that are running.
export function panelPurposes(config) {
  const i = ids(config);
  const out = [];
  if (i.ga4 || i.gtm || i.ads || i.meta) out.push('count visits');
  if (i.gtm && i.clarity) out.push('see how our pages are used');
  if (i.ads || i.meta || (i.gtm && (i.linkedin || i.uet)) || i.callTracking) out.push('measure our ads');
  return joinList(out);
}

// The panel's text when tools may run (not under a browser privacy signal).
export function panelText(config, declined) {
  return `We use ${vendorNames(config) || 'analytics'} tools to ${panelPurposes(config) || 'count visits'}. `
    + 'They never receive what you type into a form. ' + (declined ? 'They’re off in this browser. ' : '');
}

export function start({config = SITE_CONFIG, window: win = globalThis.window, document: doc = globalThis.document} = {}) {
  if (!win || !doc) return 'off';
  let storage;
  try { storage = win.localStorage; storage.getItem(STORAGE_KEY); } catch { storage = {getItem: () => null, setItem() {}}; }
  const state = consentState({config, storage, navigator: win.navigator});
  if (state === 'off') return state;

  let bar = null;
  let returnFocus = null;
  let loaded = false;
  const load = () => { if (!loaded) { loaded = true; loadTags({config, window: win, document: doc}); } };
  const close = () => {
    if (bar) bar.remove();
    bar = null;
    doc.body.classList.remove('summit-consent-open');
    if (returnFocus && returnFocus.focus) returnFocus.focus();
    returnFocus = null;
  };
  const choose = (choice) => {
    try { storage.setItem(STORAGE_KEY, JSON.stringify({choice, date: new Date().toISOString().slice(0, 10)})); } catch { /* private mode: not remembered */ }
    close();
    if (choice === 'accept') load();
    if (choice === 'decline' && loaded) {
      // Tags already running can't be unloaded: remove their cookies and reload the page without them.
      clearTagCookies(doc, win.location.hostname, config.CALL_TRACKING_COOKIE || '');
      try { win.sessionStorage && win.sessionStorage.removeItem(PAID_KEY); } catch { /* blocked */ }
      win.location.reload();
    }
  };
  const open = (focus) => {
    if (bar) return;
    const gpc = consentState({config, storage, navigator: win.navigator}) === 'gpc';
    bar = el(doc, 'div', {class: 'summit-consent', role: 'region', 'aria-label': 'Cookie settings'});
    const text = el(doc, 'p', {class: 'summit-consent-text'}, gpc
      ? 'Your browser is sending a privacy signal, so analytics, session recording, call tracking and ad tools stay off on this site. '
      : panelText(config, readChoice(storage) === 'decline'));
    text.append(el(doc, 'a', {href: '/privacy-policy/#cookies'}, 'Privacy policy'));
    const actions = el(doc, 'div', {class: 'summit-consent-actions'});
    const buttons = gpc
      ? [el(doc, 'button', {type: 'button', 'data-choice': 'close'}, 'OK')]
      : readChoice(storage) === 'decline'
        ? [el(doc, 'button', {type: 'button', 'data-choice': 'accept'}, 'Turn on'),
          el(doc, 'button', {type: 'button', 'data-choice': 'close'}, 'Keep off')]
        : [el(doc, 'button', {type: 'button', 'data-choice': 'decline'}, 'Turn off'),
          el(doc, 'button', {type: 'button', 'data-choice': 'close'}, 'Keep on')];
    for (const b of buttons) {
      b.addEventListener('click', () => (b.getAttribute('data-choice') === 'close' ? close() : choose(b.getAttribute('data-choice'))));
      actions.append(b);
    }
    bar.append(text, actions);
    bar.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    doc.body.append(bar);
    doc.body.classList.add('summit-consent-open'); // room at the page bottom so the bar covers nothing
    if (focus) buttons[0].focus();
  };

  // "Cookie settings" goes right after the footer's privacy policy link.
  const privacy = doc.querySelector('footer a[href="/privacy-policy/"]');
  if (privacy) {
    const link = el(doc, 'a', {href: '/privacy-policy/#cookies', class: 'summit-cookie-settings'}, 'Cookie settings');
    link.addEventListener('click', (e) => { e.preventDefault(); returnFocus = link; open(true); });
    privacy.after(link);
  }

  if (state === 'on') load();
  return state;
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') start();
