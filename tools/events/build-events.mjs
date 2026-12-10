// Builds the Realtor events calendar, the training library and their QR codes from
//   content/events.json     -> /realtors/events/ (list + month view), /realtors/events/<slug>/ (+ .ics, qr.svg)
//   content/trainings.json  -> /realtors/training/, /realtors/training/<slug>/ (+ qr.svg)
// plus /realtors/qr-sheet/ (staff print page, noindex), dist/realtors/realtor-catalog.mjs (slugs the
// lead handler accepts) and the matching rows in docs/handoff/route-manifest.csv.
//
// Past events move to "Past trainings" by date at build time, so rebuild after each event.
// Header and footer are copied from dist/realtors/index.html. Every page stays noindex.
// Usage: node tools/events/build-events.mjs [--now=2027-01-15T00:00:00Z] [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {encodeQr, qrSvg} from './qr.mjs';
import {listPages, pageFacts, buildGraph, headBlock, stripBlock, ORIGIN} from '../seo/site-seo.mjs';
import {LEADS_ENABLED} from '../../dist/lead-config.mjs';

export const TIME_ZONE = 'America/Denver';
export const PHONE = '801-855-8535';
export const TEL = 'tel:+18018558535';
const SITE = 'Summit Home Loans';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const MANIFEST = 'docs/handoff/route-manifest.csv';
const GENERATED = /^\/realtors\/(events|training|qr-sheet)\//;

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- time ----------
function zoneOffsetMs(ms, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(ms)).map(p => [p.type, p.value]));
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second) - ms;
}

/** "2027-01-14T09:00" in Mountain time -> Date (UTC). Handles daylight saving time. */
export function zonedToUtc(local, timeZone = TIME_ZONE) {
  const m = LOCAL.exec(local);
  if (!m) throw new Error(`Time must look like 2027-01-14T09:00, got "${local}"`);
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let ms = guess - zoneOffsetMs(guess, timeZone);
  ms = guess - zoneOffsetMs(ms, timeZone);
  return new Date(ms);
}

const MONTHS = {Jan: 'Jan.', Feb: 'Feb.', Mar: 'March', Apr: 'April', Jun: 'June', Jul: 'July', Aug: 'Aug.', Sep: 'Sept.', Oct: 'Oct.', Nov: 'Nov.', Dec: 'Dec.'};
const fmt = (opts) => new Intl.DateTimeFormat('en-US', {timeZone: TIME_ZONE, ...opts});
const longDate = d => fmt({weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}).format(d);
const shortDate = d => fmt({month: 'short', day: 'numeric', year: 'numeric'}).format(d).replace(/^[A-Z][a-z]+/, m => MONTHS[m] || m);
const isoLocalDate = d => fmt({year: 'numeric', month: '2-digit', day: '2-digit'}).format(d).replace(/(\d\d)\/(\d\d)\/(\d{4})/, '$3-$1-$2');
function clock(d) {
  const p = Object.fromEntries(fmt({hour: 'numeric', minute: '2-digit', hour12: true}).formatToParts(d).map(x => [x.type, x.value]));
  return {time: `${p.hour}:${p.minute}`, half: p.dayPeriod.toLowerCase() === 'am' ? 'a.m.' : 'p.m.'};
}
/** "Thursday, January 14, 2027, 9:00–10:30 a.m. Mountain Time" */
export function whenText(start, end) {
  const a = clock(start), b = clock(end);
  const range = a.half === b.half ? `${a.time}–${b.time} ${b.half}` : `${a.time} ${a.half}–${b.time} ${b.half}`;
  return `${longDate(start)}, ${range} Mountain Time`;
}

// ---------- data ----------
function fail(msg) { throw new Error('content: ' + msg); }

export function loadData(root = '.') {
  const read = f => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
  const ev = read('events.json'), tr = read('trainings.json');
  const trainings = tr.trainings.map(t => {
    if (!SLUG.test(t.slug)) fail(`training slug "${t.slug}"`);
    for (const k of ['title', 'summary', 'presenter']) if (!t[k]) fail(`training ${t.slug} needs ${k}`);
    if (t.video && !((t.video.type === 'youtube' && /^https:\/\/(www\.youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/.test(t.video.url)) || (t.video.type === 'mp4' && /^[\w.-]+\.mp4$/.test(t.video.file))))
      fail(`training ${t.slug}: video must be {type:"youtube", url:"https://www.youtube.com/watch?v=..."} or {type:"mp4", file:"name.mp4"}`);
    if (t.deck && !/^[\w.-]+\.pdf$/.test(t.deck.file)) fail(`training ${t.slug}: deck.file must be a PDF file name`);
    return {...t, sample: t.sample === true, description: t.description || []};
  });
  const trainingSlugs = new Set(trainings.map(t => t.slug));
  const events = ev.events.map(e => {
    if (!SLUG.test(e.slug)) fail(`event slug "${e.slug}"`);
    for (const k of ['title', 'start', 'end', 'summary', 'presenter', 'format']) if (!e[k]) fail(`event ${e.slug} needs ${k}`);
    if (!['in-person', 'online', 'hybrid'].includes(e.format)) fail(`event ${e.slug}: format is in-person, online or hybrid`);
    if (e.format !== 'online' && !e.location?.address) fail(`event ${e.slug}: in-person events need location.address`);
    if (e.onlineUrl && !/^https:\/\//.test(e.onlineUrl)) fail(`event ${e.slug}: onlineUrl must start with https://`);
    if (e.training && !trainingSlugs.has(e.training)) fail(`event ${e.slug}: no training "${e.training}"`);
    if (e.seatsLeft != null && !(Number.isInteger(e.seatsLeft) && e.seatsLeft >= 0)) fail(`event ${e.slug}: seatsLeft must be a whole number`);
    const start = zonedToUtc(e.start), end = zonedToUtc(e.end);
    if (!(end > start)) fail(`event ${e.slug}: end must be after start`);
    return {...e, sample: e.sample === true, description: e.description || [], startUtc: start, endUtc: end, when: whenText(start, end)};
  });
  const dupe = list => list.map(x => x.slug).find((s, i, a) => a.indexOf(s) !== i);
  if (dupe(events)) fail('duplicate event slug ' + dupe(events));
  if (dupe(trainings)) fail('duplicate training slug ' + dupe(trainings));
  return {events, trainings, updated: ev.updated || '2026-12-08'};
}

/** Upcoming = not yet ended, soonest first. Past = ended, most recent first. */
export function splitEvents(events, now = new Date()) {
  const t = +now;
  return {
    upcoming: events.filter(e => +e.endUtc > t).sort((a, b) => a.startUtc - b.startUtc),
    past: events.filter(e => +e.endUtc <= t).sort((a, b) => b.startUtc - a.startUtc),
  };
}

// ---------- .ics (RFC 5545) ----------
const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsTime = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/** Fold to 75 octets per line (continuations start with one space), never splitting a UTF-8 character. */
export function foldLine(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '', bytes = 0, limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74; }
    cur += ch; bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function buildIcs(e, {updated = '2026-12-08'} = {}) {
  const url = `${ORIGIN}/realtors/events/${e.slug}/`;
  const where = e.format === 'online' ? 'Online (link emailed after you register)' : [e.location.name, e.location.address].filter(Boolean).join(', ');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Summit Home Loans//Realtor events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.slug}@summithomeloans.com`,
    `DTSTAMP:${updated.replace(/-/g, '')}T000000Z`,
    `DTSTART:${icsTime(e.startUtc)}`,
    `DTEND:${icsTime(e.endUtc)}`,
    `SUMMARY:${icsText((e.sample ? 'SAMPLE: ' : '') + e.title)}`,
    `DESCRIPTION:${icsText(`${e.summary}\nPresenter: ${e.presenter}\n${e.ce ? e.ce + '\n' : ''}Details: ${url}\nQuestions: ${PHONE}`)}`,
    `LOCATION:${icsText(where)}`,
    `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

// ---------- QR ----------
export function qrUrl(kind, slug) {
  const section = kind === 'event' ? 'events' : 'training';
  return `${ORIGIN}/realtors/${section}/${slug}/?src=qr&utm_source=qr&utm_medium=event&utm_campaign=${slug}`;
}

// ---------- HTML ----------
// 2026-12-09: page wording edited in dist/ (headings, crumbs, dates, the download button) isn't in this file or the
// content JSON yet. Run it on a scratch copy and bring that wording over before running it on dist/.
function chrome(dist) {
  const h = fs.readFileSync(path.join(dist, 'realtors', 'index.html'), 'utf8');
  const csp = h.match(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/)[0];
  const top = h.slice(h.indexOf('<body'), h.indexOf('<main id="main">'));
  const bottom = h.slice(h.indexOf('</main>'));
  // Favicon, font preloads, summit-system.css and the menu script come last, after a page's own files.
  const tail = h.slice(h.indexOf('<link rel="icon"'), h.indexOf('</head>'));
  const styles = (h.slice(0, h.indexOf('<link rel="icon"')).match(/<link rel="stylesheet" href="[^"]+">/g) || []).join('');
  return {csp, top: top.replace(/^<body[^>]*>/, '').replace(/ aria-current="page"/g, ''), bottom, styles, tail};
}

function pageTitle(title) {
  const full = `${title} | ${SITE}`;
  if (full.length <= 60) return full;
  if (title.length <= 60) return title;
  fail(`title too long for search results (60 characters max): "${title}"`);
}
function pageDescription(preferred, fallback) {
  for (const d of [preferred, fallback]) if (d && d.length >= 70 && d.length <= 160) return d;
  fail(`description must be 70–160 characters: "${fallback}"`);
}

// Pages with a lead form get connect-src 'self' only once LEADS_ENABLED is true (docs/crm/highlevel-setup.md step 9).
export function formCsp(csp, scripts, enabled = LEADS_ENABLED) {
  if (!enabled || !scripts.some(s => /lead-capture|training-gate/.test(s))) return csp;
  return /connect-src [^;"]*/.test(csp) ? csp.replace(/connect-src [^;"]*/, "connect-src 'self'") : csp.replace(/(content="[^"]*)"/, "$1; connect-src 'self'\"");
}

function page(c, {title, description, h1, intro, lead = '', body, css = [], scripts = []}) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex,nofollow">' +
    `<meta name="description" content="${esc(description)}"><meta name="referrer" content="strict-origin-when-cross-origin">${formCsp(c.csp, scripts)}` +
    `<title>${esc(title)}</title>${c.styles}${css.map(h => `<link rel="stylesheet" href="${h}">`).join('')}` +
    scripts.map(s => `<script type="module" src="${s}"></script>`).join('') + c.tail +
    `</head><body class="atlas realtor-events">${c.top}<main id="main">\n` +
    `<section class="atlas-intro"><div class="layout">\n${intro}\n<h1>${esc(h1)}</h1>${lead}` +
    '</div></section>\n' + body + '\n' + c.bottom;
}

const sampleTag = x => (x.sample ? '<p class="rev-tag">Sample event</p>' : '');
const sampleTrainingTag = x => (x.sample ? '<p class="rev-tag">Sample training</p>' : '');
const placeText = e => (e.format === 'online' ? 'Online' : e.format === 'hybrid' ? `${e.location.name}, ${e.location.address}, or online` : `${e.location.name}, ${e.location.address}`);
const shortPlace = e => (e.format === 'online' ? 'online' : e.location.address.split(',').slice(-2, -1)[0]?.trim() || e.location.name);

function metaList(e, {full = false} = {}) {
  const rows = [['When', esc(e.when)], ['Where', esc(placeText(e))]];
  if (full && e.format !== 'in-person') rows.push(['Online link', e.onlineUrl ? `<a href="${esc(e.onlineUrl)}" target="_blank" rel="noopener">Join online<span class="rev-vh"> (opens in a new tab)</span></a>` : 'We email the link after you register.']);
  rows.push(['Presenter', esc(e.presenter)]);
  if (e.ce) rows.push(['CE credit', esc(e.ce)]);
  if (e.seatsLeft != null) rows.push(['Seats left', e.seatsLeft === 0 ? 'Full. Call to join the wait list.' : String(e.seatsLeft)]);
  return `<dl class="rev-meta">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

function eventCard(e) {
  return `<li class="rev-card${e.sample ? ' is-sample' : ''}">${sampleTag(e)}<h3><a href="/realtors/events/${e.slug}/">${esc(e.title)}</a></h3>` +
    `<p>${esc(e.summary)}</p>${metaList(e)}<div class="rev-actions">` +
    `<a class="rev-primary" href="/realtors/events/${e.slug}/#register">Details and registration<span class="rev-vh">: ${esc(e.title)}</span></a>` +
    `<a href="/realtors/events/${e.slug}/${e.slug}.ics" download>Add to calendar<span class="rev-vh">: ${esc(e.title)}</span></a></div></li>`;
}

function monthTables(upcoming) {
  if (!upcoming.length) return '';
  const ym = d => fmt({year: 'numeric', month: '2-digit'}).format(d).replace(/(\d\d)\/(\d{4})/, '$2-$1');
  const byDay = new Map();
  for (const e of upcoming) {
    const k = isoLocalDate(e.startUtc);
    byDay.set(k, [...(byDay.get(k) || []), e]);
  }
  const first = ym(upcoming[0].startUtc), last = ym(upcoming.at(-1).startUtc);
  const out = [];
  let [y, m] = first.split('-').map(Number);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const name = new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', {month: 'long', year: 'numeric', timeZone: 'UTC'});
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<td class="is-out"></td>');
    for (let d = 1; d <= days; d++) {
      const iso = `${key}-${String(d).padStart(2, '0')}`;
      const evs = byDay.get(iso) || [];
      cells.push(`<td${evs.length ? ' class="has-event"' : ''}><span class="rev-day">${d}</span>` +
        evs.map(e => `<a href="/realtors/events/${e.slug}/">${e.sample ? 'Sample: ' : ''}${esc(e.title)}</a>`).join('') + '</td>');
    }
    while (cells.length % 7) cells.push('<td class="is-out"></td>');
    const rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push('<tr>' + cells.slice(i, i + 7).join('') + '</tr>');
    const head = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      .map(d => `<th scope="col"><abbr title="${d}">${d.slice(0, 3)}</abbr></th>`).join('');
    out.push(`<div class="rev-month"><table class="rev-cal"><caption>${name}</caption><thead><tr>${head}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`);
    if (key === last) break;
    m++; if (m > 12) { m = 1; y++; }
  }
  return out.join('\n');
}

function eventsIndex(c, {upcoming, past}, trainingsBySlug) {
  const up = upcoming.length
    ? `<ul class="rev-list">${upcoming.map(eventCard).join('')}</ul>`
    : `<p class="rev-empty">No trainings are scheduled right now. Call <a href="${TEL}">${PHONE}</a> to hear about the next one.</p>`;
  const pastList = past.length
    ? `<ul class="rev-past">${past.map(e => `<li>${e.sample ? '<span class="rev-tag">Sample event</span>' : ''}<a href="/realtors/events/${e.slug}/">${esc(e.title)}</a><span>${esc(shortDate(e.startUtc))} · ${esc(e.presenter)}</span>` +
        (e.training && trainingsBySlug.get(e.training) ? `<a href="/realtors/training/${e.training}/">${trainingsBySlug.get(e.training).video ? 'Slides and video' : 'Slides'}<span class="rev-vh">: ${esc(e.title)}</span></a>` : '') + '</li>').join('')}</ul>`
    : '<p>Past trainings will be listed here.</p>';
  const body =
    `<section class="quote-section" id="upcoming"><div class="layout prose"><h2>Upcoming trainings</h2>${up}</div></section>\n` +
    (upcoming.length ? `<section class="route-section" id="month-view"><div class="layout prose"><h2>Month view</h2><p>Days with a training are shaded. Choose one to see the details.</p>${monthTables(upcoming)}</div></section>\n` : '') +
    `<section class="quote-section" id="past"><div class="layout prose"><h2>Past trainings</h2>${pastList}<p><a href="/realtors/training/">See every training’s slides and video</a></p></div></section>`;
  const jump = `<ul class="rev-jump"><li><a href="#upcoming">Upcoming</a></li>${upcoming.length ? '<li><a href="#month-view">Month view</a></li>' : ''}<li><a href="#past">Past trainings</a></li><li><a href="/realtors/training/">Training materials</a></li></ul>`;
  return page(c, {
    title: pageTitle('Realtor trainings and events'),
    description: 'Free trainings for real estate agents from Summit Home Loans in Kaysville and online. See dates, register and add sessions to your calendar.',
    h1: 'Trainings for real estate agents',
    intro: '<a class="crumb" href="/realtors/">Realtor resources</a>',
    lead: `<p>Short, practical sessions on the loan questions your buyers ask, at our Kaysville office or online. They’re free and open to any real estate agent. Times are Mountain Time.</p>${jump}`,
    body,
    css: ['/realtors/events/events.css'],
  });
}

function rsvpForm(e) {
  return `<form class="lead-form" data-lead-form="event_rsvp" data-lead-success="Thanks, you’re registered. We’ll email a confirmation with the details." hidden>
<input type="hidden" name="eventSlug" value="${esc(e.slug)}">
<label class="lead-field"><span>First name</span><input name="firstName" autocomplete="given-name" maxlength="60" required></label>
<label class="lead-field"><span>Last name</span><input name="lastName" autocomplete="family-name" maxlength="60" required></label>
<label class="lead-field"><span>Email</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required></label>
<label class="lead-field"><span>Mobile number</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required></label>
<label class="lead-field"><span>Brokerage</span><input name="brokerage" autocomplete="organization" maxlength="120" required></label>
<label class="lead-field"><span>License number (optional)</span><input name="licenseNumber" maxlength="40"></label>
<div data-consent="sms_event_reminder"></div>
<div data-consent="event_rsvp_notice"></div>
<div class="lead-actions"><button type="submit" class="whole-action">Register</button></div>
</form>`;
}

function eventPage(c, e, {isPast, training}) {
  const desc = pageDescription(`${shortDate(e.startUtc)}, ${shortPlace(e)}. ${e.summary}`, e.summary);
  const register = isPast
    ? `<section class="route-section" id="register"><div class="layout prose"><h2>This training has ended</h2><p class="rev-ended">It was held ${esc(e.when)}.` +
      (training ? ` The <a href="/realtors/training/${training.slug}/">slides${training.video ? ' and video' : ''}</a> are in the training library.` : '') +
      ` See <a href="/realtors/events/">upcoming trainings</a>.</p></div></section>`
    : `<section class="route-section" id="register"><div class="layout prose rev-register"><h2>Register</h2>` +
      (e.sample ? '<p class="rev-note">This is a sample event for the preview. Registration here is a test and nothing is sent.</p>' : '') +
      (e.seatsLeft === 0 ? `<p class="rev-ended">This session is full. Call <a href="${TEL}">${PHONE}</a> to join the wait list.</p>` : rsvpForm(e)) +
      `<p class="rev-call">Prefer to call? <a href="${TEL}">${PHONE}</a></p></div></section>`;
  return page(c, {
    title: pageTitle(e.title),
    description: desc,
    h1: e.title,
    intro: `<a class="crumb" href="/realtors/events/">Trainings for agents</a>\n${sampleTag(e)}`,
    lead: `<p>${esc(e.summary)}</p>`,
    body: `<section class="quote-section" id="details"><div class="layout prose">${metaList(e, {full: true})}` +
      `<div class="rev-actions rev-details"><a href="/realtors/events/${e.slug}/${e.slug}.ics" download>Add to calendar (.ics)</a></div>` +
      e.description.map(p => `<p>${esc(p)}</p>`).join('') + '</div></section>\n' + register,
    css: ['/realtors/events/events.css', '/lead-capture.css'],
    scripts: isPast || e.seatsLeft === 0 ? [] : ['/lead-capture.mjs'],
  });
}

function trainingFiles(t) {
  const items = [];
  if (t.deck) items.push(`<li><a href="/realtors/training/files/${esc(t.deck.file)}" download>${esc(t.deck.label || 'Slide deck (PDF)')}</a></li>`);
  if (t.video?.type === 'youtube') items.push(`<li><a href="${esc(t.video.url)}" target="_blank" rel="noopener">Watch the video on YouTube<span class="rev-vh"> (opens in a new tab)</span></a></li>`);
  if (t.video?.type === 'mp4') items.push(`<li><a href="/realtors/training/files/${esc(t.video.file)}">${esc(t.video.label || 'Watch the video (MP4)')}</a></li>`);
  return items;
}

function trainingPage(c, t, event) {
  const files = trainingFiles(t);
  const includes = [t.deck && (t.deck.label || 'Slide deck (PDF)'), t.video && (t.video.type === 'youtube' ? 'Video (YouTube)' : 'Video (MP4)')].filter(Boolean);
  const list = `<ul>${files.join('')}</ul>`;
  const gate = files.length
    ? `<h2>Get the materials</h2><p>Tell us who you are and the links appear right here.</p>
<form class="lead-form" data-lead-form="training_download" data-lead-manual data-files="training-files" data-lead-success="Thanks. Your links are below." hidden>
<input type="hidden" name="trainingSlug" value="${esc(t.slug)}">
<label class="lead-field"><span>First name</span><input name="firstName" autocomplete="given-name" maxlength="60" required></label>
<label class="lead-field"><span>Last name (optional)</span><input name="lastName" autocomplete="family-name" maxlength="60"></label>
<label class="lead-field"><span>Email</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required></label>
<label class="lead-field"><span>Brokerage</span><input name="brokerage" autocomplete="organization" maxlength="120" required></label>
<div data-consent="training_notice"></div>
<div class="lead-actions"><button type="submit" class="whole-action">Show the downloads</button></div>
</form>
<div class="rev-files" id="training-files" hidden><h3>Your downloads</h3>${list}</div>
<noscript><div class="rev-files"><h3>Downloads</h3>${list}</div></noscript>`
    : '<h2>Materials</h2><p>The slides for this training aren’t posted yet.</p>';
  return page(c, {
    title: pageTitle(t.title),
    description: pageDescription(t.summary, t.summary),
    h1: t.title,
    intro: `<a class="crumb" href="/realtors/training/">Training materials</a>\n${sampleTrainingTag(t)}`,
    lead: `<p>${esc(t.summary)}</p>`,
    body: '<section class="quote-section"><div class="layout prose">' +
      `<dl class="rev-meta"><div><dt>Presented</dt><dd>${t.presented ? esc(shortDate(zonedToUtc(t.presented + 'T12:00'))) : 'Recorded session'}</dd></div><div><dt>Presenter</dt><dd>${esc(t.presenter)}</dd></div>` +
      (event ? `<div><dt>Session</dt><dd><a href="/realtors/events/${event.slug}/">${esc(event.title)}</a></dd></div>` : '') + '</dl>' +
      t.description.map(p => `<p>${esc(p)}</p>`).join('') +
      (includes.length ? `<p>Included:</p><ul class="rev-includes">${includes.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '') +
      '</div></section>\n' +
      `<section class="route-section" id="materials"><div class="layout prose rev-register">${gate}<p class="rev-call">Questions? Call <a href="${TEL}">${PHONE}</a></p></div></section>`,
    css: ['/realtors/events/events.css', '/lead-capture.css'],
    scripts: files.length ? ['/realtors/training/training-gate.mjs'] : [],
  });
}

function trainingIndex(c, trainings) {
  const cards = trainings.length
    ? `<ul class="rev-list">${trainings.map(t => `<li class="rev-card${t.sample ? ' is-sample' : ''}">${sampleTrainingTag(t)}<h3><a href="/realtors/training/${t.slug}/">${esc(t.title)}</a></h3><p>${esc(t.summary)}</p>` +
        `<p>${t.presented ? esc(shortDate(zonedToUtc(t.presented + 'T12:00'))) + ' · ' : ''}${esc(t.presenter)}</p></li>`).join('')}</ul>`
    : '<p class="rev-empty">Slides and videos will be posted here after each training.</p>';
  return page(c, {
    title: pageTitle('Realtor training materials'),
    description: 'Slides and videos from Summit Home Loans trainings for real estate agents. Short form, then download the deck or watch the session.',
    h1: 'Training slides and videos',
    intro: '<a class="crumb" href="/realtors/">Realtor resources</a>',
    lead: '<p>Slides and recordings from our trainings for agents. Each one asks for your name, email and brokerage, then shows the links.</p><ul class="rev-jump"><li><a href="/realtors/events/">Upcoming trainings</a></li></ul>',
    body: `<section class="quote-section"><div class="layout prose"><h2>Trainings</h2>${cards}</div></section>`,
    css: ['/realtors/events/events.css'],
  });
}

function qrSheet(c, items) {
  return page(c, {
    title: pageTitle('QR codes for Realtor trainings'),
    description: 'Staff page: printable QR codes for each Summit Home Loans training page and event page, with the tracking link each one opens.',
    h1: 'QR codes for printing',
    intro: '<a class="crumb rev-no-print" href="/realtors/events/">Trainings for agents</a>',
    body: `<section class="quote-section"><div class="layout prose"><p class="rev-no-print">For Summit staff. This page isn’t linked from the site and is hidden from search, but anyone with the address can open it. Print with your browser’s Print command; each code opens the page with <code>?src=qr</code> and UTM tags so visits from print show up as source “qr”.</p>` +
      `<ul class="rev-qr-grid">${items.map(i => `<li class="rev-qr">${i.sample ? '<span class="rev-tag">Sample</span>' : ''}<img src="${i.svg}" width="192" height="192" alt="QR code for ${esc(i.title)}"><h3>${esc(i.title)}</h3><span>${esc(i.kind)}</span><code>${esc(i.url)}</code><a href="${i.svg}" download>Download SVG<span class="rev-vh">: ${esc(i.title)}</span></a></li>`).join('')}</ul></div></section>`,
    css: ['/realtors/events/events.css'],
  });
}

function catalogModule(events, trainings) {
  const ev = Object.fromEntries(events.map(e => [e.slug, {title: e.title, start: e.startUtc.toISOString(), end: e.endUtc.toISOString(), date: isoLocalDate(e.startUtc), when: e.when, sample: e.sample}]));
  const tr = Object.fromEntries(trainings.map(t => [t.slug, {title: t.title, sample: t.sample}]));
  return `// Generated by tools/events/build-events.mjs from content/events.json and content/trainings.json. Don't edit.
// Used by dist/lead-forms.mjs: the lead handler only accepts these slugs, and takes titles and times from here.
export const EVENTS = ${JSON.stringify(ev, null, 2)};

export const TRAININGS = ${JSON.stringify(tr, null, 2)};
`;
}

// ---------- route manifest ----------
const csvCell = v => (/[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
export function updateManifest(text, rows) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const trailing = lines.at(-1) === '' ? lines.pop() : null;
  const kept = [lines[0], ...lines.slice(1).filter(l => !GENERATED.test(l.split(',')[0]))];
  for (const r of rows.sort((a, b) => a[0].localeCompare(b[0]))) {
    const line = r.map(csvCell).join(',');
    let i = kept.findIndex((l, idx) => idx > 0 && l.split(',')[0] > r[0]);
    if (i < 0) i = kept.length;
    kept.splice(i, 0, line);
  }
  return kept.join(nl) + (trailing !== null ? nl : '');
}

// ---------- build ----------
export function build({root = '.', now = new Date(), write = true} = {}) {
  const dist = path.join(root, 'dist');
  const {events, trainings, updated} = loadData(root);
  const c = chrome(dist);
  const split = splitEvents(events, now);
  const trainingsBySlug = new Map(trainings.map(t => [t.slug, t]));
  const files = new Map(); // relative path -> content
  const pages = []; // {route, html, title, h1, description, sample}
  const add = (route, html, meta) => pages.push({route, html, ...meta});

  add('/realtors/events/', eventsIndex(c, split, trainingsBySlug), {sitemap: events.some(e => !e.sample) ? 'yes' : 'no'});
  for (const e of events) {
    add(`/realtors/events/${e.slug}/`, eventPage(c, e, {isPast: split.past.includes(e), training: trainingsBySlug.get(e.training)}), {sitemap: e.sample ? 'no' : 'yes'});
    files.set(`realtors/events/${e.slug}/${e.slug}.ics`, buildIcs(e, {updated}));
  }
  add('/realtors/training/', trainingIndex(c, trainings), {sitemap: trainings.some(t => !t.sample) ? 'yes' : 'no'});
  for (const t of trainings) {
    add(`/realtors/training/${t.slug}/`, trainingPage(c, t, events.find(e => e.slug === t.event)), {sitemap: t.sample ? 'no' : 'yes'});
    for (const f of [t.deck?.file, t.video?.file].filter(Boolean))
      if (!fs.existsSync(path.join(dist, 'realtors', 'training', 'files', f))) console.warn(`warning: training ${t.slug}: missing dist/realtors/training/files/${f}`);
  }
  const qrItems = [
    ...trainings.map(t => ({kind: 'Training page', slug: t.slug, title: t.title, sample: t.sample, url: qrUrl('training', t.slug), svg: `/realtors/training/${t.slug}/qr.svg`})),
    ...split.upcoming.map(e => ({kind: 'Event page', slug: e.slug, title: e.title, sample: e.sample, url: qrUrl('event', e.slug), svg: `/realtors/events/${e.slug}/qr.svg`})),
  ];
  for (const e of split.past) files.set(`realtors/events/${e.slug}/qr.svg`, qrSvg(encodeQr(qrUrl('event', e.slug)), {title: 'QR code: ' + e.title}));
  for (const i of qrItems) files.set(i.svg.slice(1), qrSvg(encodeQr(i.url), {title: 'QR code: ' + i.title}));
  add('/realtors/qr-sheet/', qrSheet(c, qrItems), {sitemap: 'no'});

  // SEO block (canonical, social tags, JSON-LD) from tools/seo/site-seo.mjs, same as every other page.
  const names = new Map();
  for (const p of listPages(dist)) {
    const f = pageFacts(fs.readFileSync(p.file, 'utf8'));
    names.set(p.route, (f.h1 || f.title.replace(/\s*\|.*$/, '')).slice(0, 80));
  }
  for (const p of pages) { const f = pageFacts(p.html); names.set(p.route, (f.h1 || f.title).slice(0, 80)); }
  for (const p of pages) {
    const html = stripBlock(p.html);
    const facts = pageFacts(html);
    const block = headBlock({route: p.route, facts, graph: buildGraph({route: p.route, facts, html, names, isHome: false})});
    p.html = html.replace('</title>', '</title>' + block);
    p.facts = facts;
    files.set(p.route.slice(1) + 'index.html', p.html);
  }
  files.set('realtors/realtor-catalog.mjs', catalogModule(events, trainings));

  const manifestRows = pages.map(p => [p.route, 'Main site', p.facts.title, p.facts.h1, p.facts.description, p.sitemap,
    'dist' + p.route + 'index.html', '']);
  const manifestPath = path.join(root, MANIFEST);
  const manifest = updateManifest(fs.readFileSync(manifestPath, 'utf8'), manifestRows);

  if (write) {
    // Remove pages for events or trainings that are no longer in the data.
    for (const section of ['events', 'training']) {
      const dir = path.join(dist, 'realtors', section);
      if (!fs.existsSync(dir)) continue;
      const keep = new Set((section === 'events' ? events : trainings).map(x => x.slug));
      for (const d of fs.readdirSync(dir, {withFileTypes: true}))
        if (d.isDirectory() && d.name !== 'files' && !keep.has(d.name) && fs.existsSync(path.join(dir, d.name, 'index.html')))
          fs.rmSync(path.join(dir, d.name), {recursive: true});
    }
    for (const [rel, content] of files) {
      const out = path.join(dist, rel);
      fs.mkdirSync(path.dirname(out), {recursive: true});
      fs.writeFileSync(out, content);
    }
    fs.writeFileSync(manifestPath, manifest);
  }
  return {events, trainings, ...split, pages, files, manifest, qrItems};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv.find(a => a.startsWith('--now='));
  const now = arg ? new Date(arg.slice(6)) : new Date();
  const r = build({now, write: !process.argv.includes('--dry-run')});
  const samples = [...r.events, ...r.trainings].filter(x => x.sample).length;
  console.log(`events: ${r.upcoming.length} upcoming, ${r.past.length} past; trainings: ${r.trainings.length}; ${r.files.size} files; ${r.qrItems.length} QR codes` +
    (samples ? `; ${samples} SAMPLE item(s) to remove before launch` : ''));
}
