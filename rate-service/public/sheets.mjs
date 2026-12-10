const $ = (s) => document.querySelector(s);
const API = '/api/admin/sheets';
let data = null, busy = false;

/** Builds an element. Text is always set as text, never as HTML. */
function el(tag, props = {}, ...children) {
  const { dataset, ...rest } = props, node = Object.assign(document.createElement(tag), rest);
  Object.assign(node.dataset, dataset ?? {});
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}
const when = (iso) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(iso));
const usd = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
const pts = (v) => (v === null ? '—' : v.toFixed(3).replace('-', '−'));
const pct = (v) => `${v.toFixed(3)}%`;
const STATUS = { usable: 'Ready to quote', paused: 'Paused', suspended: 'Lender stopped', none: 'Nothing published', 'not-current': 'Published sheet expired', superseded: 'Newer sheet waiting, so not quoted' };
const ROLES = { 'lower-rate': 'Lower rate', headline: 'Balanced', 'lower-cost': 'Lower cost' };
const EVENTS = { 'draft-saved': 'Draft saved', 'draft-discarded': 'Draft discarded', published: 'Published', suspended: 'Lender stopped', resumed: 'Lender resumed', paused: 'All quotes paused', unpaused: 'Quotes resumed' };

function say(text, isError = false) {
  const s = $('#status');
  s.textContent = text;
  s.dataset.kind = isError ? 'error' : 'info';
  if (isError) s.focus();
}
async function call(path, body) {
  const response = await fetch(API + path, body === undefined ? { cache: 'no-store' }
    : { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Summit-Admin': '1' }, body: JSON.stringify(body) });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error([json.error ?? 'Something went wrong. Nothing was changed.', ...(json.details ?? []).map((d) => d.message ?? d)].join(' '));
  return json;
}
/** Sends one action with the person's name, then refreshes the page. */
async function act(action, body, done) {
  if (busy) return false;
  const name = $('#name').value.trim();
  if (name.length < 2) { say('Enter your name first.', true); $('#name').focus(); return false; }
  busy = true;
  say('Working…');
  try {
    const result = await call(`/${action}`, { ...body, name });
    await refresh();
    say(typeof done === 'function' ? done(result) : done);
    return true;
  } catch (e) { say(e.message, true); return false; } finally { busy = false; }
}

function typed(label, buttonText, run, extra = []) {
  const input = el('input', { required: true, autocomplete: 'off', spellcheck: false });
  const form = el('form', { className: 'typed' }, ...extra, el('label', { className: 'narrow' }, label, input), el('button', { textContent: buttonText }));
  form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value.trim()); });
  return form;
}
function table(caption, head, rows) {
  return el('div', { className: 'scroll', tabIndex: 0, role: 'region', ariaLabel: caption }, el('table', {}, el('caption', { textContent: caption }),
    el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { scope: 'col', textContent: h })))),
    el('tbody', {}, ...rows.map((cells) => el('tr', {}, ...cells.map((c, i) => el(i ? 'td' : 'th', i ? { textContent: c } : { scope: 'row', textContent: c })))))));
}

function lenderCard(lender) {
  const comp = lender.compLimit?.compLimits;
  const rows = lender.states.map((s) => {
    const open = el('button', { type: 'button', textContent: s.draft ? 'Compare and publish' : 'View', ariaLabel: `${s.draft ? 'Compare and publish' : 'View'} ${lender.name} ${s.state}` });
    open.addEventListener('click', () => compare(lender.id, s.state));
    return el('li', {}, el('strong', { textContent: `${s.state}: ` }), STATUS[s.status],
      s.published ? el('div', { className: 'help', textContent: `Published: effective ${when(s.published.effectiveAt)}, expires ${when(s.published.expiresAt)}` }) : null,
      s.draft ? el('div', { className: 'help', textContent: `Draft: effective ${when(s.draft.effectiveAt)}, expires ${when(s.draft.expiresAt)}${s.draft.warnings ? `, ${s.draft.warnings} to check` : ''}` }) : null, open);
  });
  const reason = el('input', { required: true, maxLength: 200, autocomplete: 'off' });
  const stop = el('form', { className: 'typed' }, el('label', { className: 'narrow' }, `Reason to stop quoting ${lender.name}`, reason), el('button', { textContent: `Stop ${lender.name}` }));
  stop.addEventListener('submit', (e) => { e.preventDefault(); act('suspend-lender', { lenderId: lender.id, reason: reason.value }, `${lender.name} is stopped.`); });
  return el('article', { className: 'lender' }, el('h3', { textContent: lender.name }),
    lender.suspended ? el('p', { dataset: { kind: 'error' }, textContent: `Stopped: ${lender.suspendedReason ?? 'no reason recorded'}` }) : null,
    comp ? null : el('p', { textContent: 'Not priced yet: its compensation limit isn’t recorded.' }),
    rows.length ? el('ul', { className: 'states' }, ...rows) : el('p', { textContent: 'No sheet has been read yet.' }),
    lender.suspended ? typed(`Type RESUME to quote ${lender.name} again`, `Resume ${lender.name}`, (approval) => act('resume-lender', { lenderId: lender.id, approval }, `${lender.name} is resumed.`)) : stop);
}

const optionText = (p) => (p === null ? '—' : p.options.length ? p.options.map((o) => `${ROLES[o.role]}: ${pct(o.ratePct)} rate, ${pct(o.aprPct)} APR, ${usd(o.points)} points`).join('\n') : `Not priced. ${p.reason}`);

async function compare(lenderId, state) {
  let c;
  try { c = await call(`/compare?lender=${encodeURIComponent(lenderId)}&state=${encodeURIComponent(state)}`); } catch (e) { say(e.message, true); return; }
  const body = $('#compare-body'), acks = [];
  $('#compare-title').textContent = `${c.name}, ${c.state}`;
  body.replaceChildren(
    el('p', { textContent: c.draft ? `Draft effective ${when(c.draft.effectiveAt)}, expires ${when(c.draft.expiresAt)}.` : 'There is no draft.' }),
    el('p', { textContent: c.published ? `Published sheet effective ${when(c.published.effectiveAt)}, expires ${when(c.published.expiresAt)}.` : 'Nothing is published yet, so check the draft against the lender’s own sheet.' }),
    el('ul', {}, ...c.notes.map((n) => el('li', { textContent: n }))),
    table('Check scenarios (made-up borrowers)', ['Scenario', 'Published', 'Draft'], c.scenarios.map((s) => [s.name, optionText(s.published), optionText(s.draft)])),
    ...c.ladders.map((l) => el('details', {}, el('summary', { textContent: l.program }),
      el('p', { className: 'help', textContent: `Lender fee ${l.lenderFee === null ? 'not printed' : usd(l.lenderFee)}. Largest loan ${usd(l.maxLoan)}. Points before compensation; a minus sign is a credit.` }),
      table(`${l.program}: ${c.lockDays}-day lock`, ['Rate', 'Published', 'Draft', 'Note'], l.rows.map((r) => [pct(r.ratePct), pts(r.published), pts(r.draft), r.notQuoted ? 'Not quoted: a lower rate pays more' : ''])))),
    c.draft && c.published ? (c.adjustmentChanges.length
      ? table('Adjustments that changed', ['Table', 'Cell', 'Published', 'Draft'], c.adjustmentChanges.map((a) => [a.table, a.where, pts(a.published), pts(a.draft)]))
      : el('p', { textContent: 'No adjustments changed.' })) : '',
  );
  if (c.draft) {
    const extra = [];
    if (c.warnings.length) {
      extra.push(el('fieldset', {}, el('legend', { textContent: 'Check each one' }), ...c.warnings.map((w) => {
        const box = el('input', { type: 'checkbox', value: w.id });
        acks.push(box);
        return el('label', { className: 'check' }, box, w.message);
      })));
    }
    const parity = el('input', { maxLength: 350, autocomplete: 'off', required: c.needsParityRef });
    if (c.needsParityRef) extra.push(el('label', { className: 'narrow' }, 'Lender comparison you did (first sheet from this reader)', parity));
    const ready = data.liveEnabled && c.draftIsCurrent;
    body.append(el('h3', { textContent: 'Publish this draft' }),
      ready ? typed('Type PUBLISH to confirm', `Publish ${c.name} ${c.state}`, async (approval) => {
        if (await act('publish', { lenderId, state, sheetId: c.draft.sheetId, approval, parityRef: parity.value, acknowledged: acks.filter((b) => b.checked).map((b) => b.value) }, `${c.name} ${c.state} is published.`)) $('#compare').hidden = true;
      }, extra) : el('div', {}, ...extra.filter((x) => x.tagName === 'FIELDSET'), el('p', { textContent: data.liveEnabled ? 'This draft is outside its effective time, so it can’t be published.' : 'Publishing is turned off on this computer. You can review drafts only.' })),
      el('h3', { textContent: 'Discard this draft' }),
      typed('Type DISCARD to confirm', 'Discard draft', async (approval) => { if (await act('discard', { lenderId, state, approval }, 'Draft discarded.')) $('#compare').hidden = true; }));
  }
  $('#compare').hidden = false;
  $('#compare-title').focus();
}

async function refresh() {
  data = await call('');
  $('#overall').textContent = `${data.paused ? 'All quotes are paused. ' : ''}${data.liveEnabled ? 'Publishing is on.' : 'Publishing is turned off on this computer. Drafts only.'} The website isn’t connected.`;
  $('#missing').replaceChildren(...(data.missing.length ? [el('p', { textContent: 'Still missing:' }), el('ul', {}, ...data.missing.map((m) => el('li', { textContent: m })))] : []));
  $('#lenders').replaceChildren(...data.lenders.map(lenderCard));
  $('#pause-help').textContent = data.paused ? 'No lender is quoted until you resume.' : 'Stops quotes from every lender at once.';
  $('#pause-label').textContent = `Type ${data.paused ? 'RESUME' : 'PAUSE'} to confirm`;
  $('#pause-button').textContent = data.paused ? 'Resume quotes' : 'Pause all quotes';
  const chosen = $('#comp [name=lenderId]').value;
  $('#comp [name=lenderId]').replaceChildren(...data.lenders.map((l) => el('option', { value: l.id, textContent: l.name })));
  if (chosen) $('#comp [name=lenderId]').value = chosen;
  const limit = (v, f) => (v === null ? 'no limit' : f(v));
  $('#comp-now').textContent = data.lenders.map((l) => (l.compLimit ? `${l.name}: ${limit(l.compLimit.compLimits.maxLpcPct, (v) => `${v}%`)} by percent, ${limit(l.compLimit.compLimits.maxLpcDollars, usd)} by dollars (${l.compLimit.source}).` : `${l.name}: not recorded.`)).join(' ');
  $('#mi-now').textContent = data.miCard ? `Recorded ${when(data.miCard.at)} by ${data.miCard.recordedBy}: ${data.miCard.cells} rates (${data.miCard.source}).` : 'Not recorded.';
  $('#history').replaceChildren(...(data.history.length ? data.history.map((h) => el('li', { textContent: `${when(h.at)}: ${EVENTS[h.event] ?? h.event}${h.lender ? `, ${h.lender}` : ''}${h.state ? ` ${h.state}` : ''}, by ${h.actor}${h.reason ? ` (${h.reason})` : ''}` })) : [el('li', { textContent: 'None yet.' })]));
}

$('#load').addEventListener('click', () => act('load', {}, ({ result }) => Object.entries(result).flatMap(([id, rows]) => rows.map((r) =>
  `${data.lenders.find((l) => l.id === id)?.name ?? id} ${r.state}: ${{ saved: 'draft saved', unchanged: 'already read', failed: 'not read' }[r.status]}${r.error ? ` (${r.error})` : ''}.`)).join(' ')));
$('#pause').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = e.target.elements.approval, paused = data.paused;
  if (await act(paused ? 'resume' : 'pause', { approval: input.value.trim() }, paused ? 'Quotes are resumed.' : 'All quotes are paused.')) input.value = '';
});
const amount = (text) => (text.trim() === '' ? undefined : Number(text.replace(/[$,%\s]/g, '')));
$('#comp').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  // "No limit" needs its own tick: a blank box is unknown.
  if (await act('comp-limit', { lenderId: f.lenderId.value, maxLpcPct: f.noPct.checked ? null : amount(f.pct.value), maxLpcDollars: f.noDollars.checked ? null : amount(f.dollars.value), source: f.source.value }, 'Compensation limit saved.')) e.target.reset();
});
$('#mi').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  if (await act('mi-card', { table: f.table.value, variants: [...f.variants].filter((v) => v.checked).map((v) => v.value), source: f.source.value }, 'Mortgage insurance card saved.')) e.target.reset();
});
refresh().catch((e) => { $('#overall').textContent = 'The sheets could not be loaded.'; say(e.message, true); });
