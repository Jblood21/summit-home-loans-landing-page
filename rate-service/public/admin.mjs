const form = document.querySelector('#pricing');
const pause = document.querySelector('#pause');
const rows = document.querySelector('#rows');
const current = document.querySelector('#current');
const status = document.querySelector('#status');
const pauseStatus = document.querySelector('#pause-status');
const publish = document.querySelector('#publish');
const pauseButton = document.querySelector('#pause-button');
const copy = document.querySelector('#copy-config');
const loadDraft = document.querySelector('#load-draft');
const saveDraft = document.querySelector('#save-draft');
const draftStatus = document.querySelector('#draft-status');
const liveStatus = document.querySelector('#live-status');
let draft = null;
let liveEnabled = false;
let busy = false;
function setBusy(value) {
  busy = value;
  saveDraft.disabled = value;
  publish.disabled = value || !liveEnabled;
  pauseButton.disabled = value;
  copy.disabled = value;
  loadDraft.disabled = value;
}
setBusy(false);
const rowTemplate = document.querySelector('#row-template');
const feeTemplate = document.querySelector('#fee-template');
const timePreview = document.querySelector('#times');
const headers = {'Content-Type': 'application/json', 'X-Summit-Admin': '1'};
let previous = null;

function message(target, text, isError = false) {
  target.textContent = text;
  target.dataset.kind = isError ? 'error' : 'info';
}

async function request(path, body) {
  const response = await fetch(path, body === undefined ? {cache:'no-store'} : {
    method:'POST', cache:'no-store', headers, body: JSON.stringify(body)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.error) {
    if (response.status === 401 || (response.status === 403 && !result.error)) throw new Error('Your admin session is not authorized. Sign in again.');
    throw new Error(result.error || 'Pricing request failed.');
  }
  return result;
}

function fill(control, value) {
  if (control.type === 'checkbox') control.checked = value === true;
  else if (value !== undefined && value !== null) control.value = String(value);
}
function read(control) {
  if (control.type === 'checkbox') return control.checked;
  if (control.type === 'number') return control.value === '' ? null : control.valueAsNumber;
  return control.value.trim();
}
function renumber() {
  [...rows.children].forEach((row, index) => {
    const n = index + 1;
    row.querySelector('.row-title').textContent = 'Pricing row ' + n;
    row.querySelector('.remove-row').setAttribute('aria-label', 'Remove pricing row ' + n);
    row.querySelector('.duplicate-row').setAttribute('aria-label', 'Duplicate pricing row ' + n + ' configuration');
  });
}
function addFee(row, fee = {}) {
  const node = feeTemplate.content.firstElementChild.cloneNode(true);
  for (const input of node.querySelectorAll('[data-fee]')) fill(input, fee[input.dataset.fee]);
  const toggle = node.querySelector('.fee-formula-toggle');
  const formula = node.querySelector('.fee-formula');
  toggle.checked = Object.hasOwn(fee,'perThousand') && Object.hasOwn(fee,'basis');
  const update = () => {
    formula.hidden = !toggle.checked;
    for (const control of formula.querySelectorAll('[data-fee]')) control.disabled = !toggle.checked;
  };
  toggle.addEventListener('change',update);
  update();
  node.querySelector('.remove-fee').addEventListener('click', () => {
    node.remove();
    row.querySelector('.add-fee').focus();
  });
  row.querySelector('.fees').append(node);
  return node;
}
function readRow(row) {
  const record = {};
  const mi = {};
  for (const input of row.querySelectorAll('[data-field]')) {
    const key = input.dataset.field;
    (['annualPct','months','basis','upfrontPct','financeUpfront'].includes(key) ? mi : record)[key] = read(input);
  }
  record.mi = mi;
  record.fees = Array.from(row.querySelectorAll('.fee'), fee =>
    Object.fromEntries(Array.from(fee.querySelectorAll('[data-fee]:not(:disabled)'), input => [input.dataset.fee, read(input)]))
  );
  return record;
}
function addRecord(record = {}, includePricing = false) {
  const row = rowTemplate.content.firstElementChild.cloneNode(true);
  const configuration = {...record, ...record.mi};
  if (!includePricing) { delete configuration.ratePct; delete configuration.pointsPct; }
  for (const input of row.querySelectorAll('[data-field]')) fill(input, configuration[input.dataset.field]);
  const product = row.querySelector('[data-field=product]');
  const firstBuyer = row.querySelector('[data-field=requireFirstTimeBuyer]');
  let beforeMandatory = product.value !== 'CONV3' && firstBuyer.checked;
  const updateFirstBuyer = () => {
    if (product.value === 'CONV3') {
      if (!firstBuyer.disabled) beforeMandatory = firstBuyer.checked && configuration.product !== 'CONV3';
      firstBuyer.checked = true;
      firstBuyer.disabled = true;
    } else if (firstBuyer.disabled) {
      firstBuyer.disabled = false;
      firstBuyer.checked = beforeMandatory;
    }
  };
  product.addEventListener('change',updateFirstBuyer);
  updateFirstBuyer();
  const fees = record.fees || [{category:'title'},{category:'lender'},{category:'recording'}];
  for (const fee of fees) addFee(row, fee);
  row.querySelector('.add-fee').addEventListener('click', () => addFee(row).querySelector('input').focus());
  row.querySelector('.duplicate-row').addEventListener('click', () => addRecord(readRow(row)).querySelector('[data-field=product]').focus());
  row.querySelector('.remove-row').addEventListener('click', () => {
    row.remove();
    renumber();
    document.querySelector('#add-record').focus();
  });
  rows.append(row);
  renumber();
  return row;
}

const denver = new Intl.DateTimeFormat('en-CA',{
  timeZone:'America/Denver', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});
function mountainWallTime(moment) {
  return Object.fromEntries(denver.formatToParts(moment).map(part => [part.type, part.value]));
}
function moment(prefix, label) {
  const date = form.elements.namedItem(prefix+'Date').value;
  const time = form.elements.namedItem(prefix+'Time').value;
  const zone = form.elements.namedItem(prefix+'Zone').value;
  if (!date || !time || !zone) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw new Error(label+' has an invalid date or time.');
  const iso = date+'T'+time+':00'+zone;
  const instant = new Date(iso);
  if (!Number.isFinite(instant.getTime())) throw new Error(label+' has an invalid date or time.');
  if (zone !== '+00:00') {
    const w = mountainWallTime(instant);
    if ([w.year,w.month,w.day].join('-') !== date || [w.hour,w.minute].join(':') !== time) {
      throw new Error(label+' does not match that Mountain Time offset. Check daylight saving time or use UTC.');
    }
  }
  return iso;
}
function previewTimes() {
  try {
    const effective = moment('effective','Effective time');
    const expires = moment('expires','Expiration time');
    timePreview.textContent = [effective && 'Effective: '+effective, expires && 'Expires: '+expires].filter(Boolean).join('\n');
  } catch (error) { timePreview.textContent = error.message; }
}
form.addEventListener('input', previewTimes);
form.addEventListener('change', previewTimes);
document.querySelector('#add-record').addEventListener('click', () => addRecord().querySelector('[data-field=product]').focus());

async function refresh() {
  try {
    const result = await request('/api/admin/current');
    previous = result.snapshot || null;
    draft = result.draft || null;
    liveEnabled = result.liveEnabled === true;
    copy.hidden = !previous;
    loadDraft.hidden = !draft;
    message(draftStatus, draft ? 'Saved draft: '+draft.id : 'No saved draft.');
    message(liveStatus, liveEnabled ? 'Live publishing is enabled on the server.' : 'Live publishing is disabled. You can still save a draft.');
    setBusy(busy);
    if (previous) {
      const count = Array.isArray(previous.records) ? previous.records.length : 0;
      const expired = new Date(previous.expiresAt).getTime() <= Date.now();
      const pending = new Date(previous.effectiveAt).getTime() > Date.now();
      const state = result.paused === true ? 'Paused' : !liveEnabled || previous.mode !== 'live' ? 'Not live' : expired ? 'Expired' : pending ? 'Scheduled' : 'Live';
      message(current, state+': '+previous.id+' · '+count+' pricing rows · Effective '+previous.effectiveAt+' · Expires '+previous.expiresAt);
    } else {
      message(current, 'No current pricing snapshot.');
    }
  } catch (error) {
    previous = null;
    draft = null;
    liveEnabled = false;
    copy.hidden = true;
    loadDraft.hidden = true;
    message(liveStatus,'Live publishing is not available.');
    setBusy(busy);
    message(current, error.message, true);
  }
}

copy.addEventListener('click', () => {
  if (!previous) return;
  const hasDraft = Array.from(rows.querySelectorAll('input, select')).some(input =>
    input.type === 'checkbox' ? input.checked : Boolean(input.value && input.dataset.field !== 'propertyType')
  );
  if (hasDraft && !window.confirm('Replace the pricing rows in this draft with the last configuration?')) return;
  rows.replaceChildren();
  if (Array.isArray(previous.records)) previous.records.forEach(record => addRecord(record));
  if (!rows.children.length) addRecord();
  fill(form.elements.namedItem('lockDays'),previous.lockDays);
  message(status,'Configuration copied. Enter fresh rate and point values for every row. Dates and review details were not copied.');
});

function setDateFromSaved(prefix, date) {
  const instant = new Date(date);
  if (!Number.isFinite(instant.getTime())) return;
  const utc = instant.toISOString();
  fill(form.elements.namedItem(prefix+'Date'),utc.slice(0,10));
  fill(form.elements.namedItem(prefix+'Time'),utc.slice(11,16));
  fill(form.elements.namedItem(prefix+'Zone'),'+00:00');
}

loadDraft.addEventListener('click', () => {
  if (!draft) return;
  if (!window.confirm('Replace the form with your previously saved draft?')) return;
  form.reset();
  rows.replaceChildren();
  for (const name of ['id','sourceRef','reviewedBy','parityRef','lockDays']) fill(form.elements.namedItem(name),draft[name]);
  setDateFromSaved('effective',draft.effectiveAt);
  setDateFromSaved('expires',draft.expiresAt);
  if (Array.isArray(draft.records)) draft.records.forEach(record => addRecord(record,true));
  if (!rows.children.length) addRecord();
  previewTimes();
  message(status,'Saved draft loaded for review. Confirm all dates, rates and fees before publishing.');
  status.focus();
});

function collectSnapshot() {
  if (!form.reportValidity()) return null;
  const effectiveAt = moment('effective','Effective time');
  const expiresAt = moment('expires','Expiration time');
  if (!effectiveAt || !expiresAt || Date.parse(expiresAt) <= Date.parse(effectiveAt)) throw new Error('Expiration must be later than the effective time.');
  if (Date.parse(expiresAt) - Date.parse(effectiveAt) > 24 * 60 * 60 * 1000) throw new Error('Expiration must be within 24 hours of the effective time.');
  if (!rows.children.length || rows.children.length > 90) throw new Error('Add between 1 and 90 pricing rows.');
  const get = name => read(form.elements.namedItem(name));
  const snapshot = {id:get('id'),mode:'live',sourceRef:get('sourceRef'),reviewedBy:get('reviewedBy'),parityRef:get('parityRef'),
    effectiveAt:new Date(effectiveAt).toISOString(),expiresAt:new Date(expiresAt).toISOString(),
    lockDays:get('lockDays'),records:Array.from(rows.children,readRow)};
  for (const [name,value] of [['Snapshot ID',snapshot.id],['Rate sheet reference',snapshot.sourceRef],
    ['Reviewer',snapshot.reviewedBy]]) {
    if (!value) throw new Error(name+' cannot be blank.');
  }
  snapshot.records.forEach((row, i) => {
    const prefix = 'Pricing row '+(i+1)+': ';
    if (row.minFico > row.maxFico || row.minBaseLoan > row.maxBaseLoan) throw new Error(prefix+'check the minimum and maximum values.');
    if (row.fees.some(fee => !fee.label)) throw new Error(prefix+'give each fee a name.');
    const categories = new Set(row.fees.map(fee => fee.category));
    if (!['title','lender','recording'].every(category => categories.has(category))) throw new Error(prefix+'include title, lender and recording fees.');
    if ((row.mi.annualPct === 0) !== (row.mi.months === 0)) throw new Error(prefix+'set mortgage insurance months to 0 only when annual mortgage insurance is 0.');
    if (row.product === 'FHA35' && (row.mi.basis !== 'scheduled-average' || row.mi.annualPct <= 0 || row.mi.upfrontPct <= 0)) {
      throw new Error(prefix+'verify FHA annual and upfront mortgage insurance and use the scheduled-average basis.');
    }
    if (row.product !== 'FHA35' && (row.mi.upfrontPct !== 0 || row.mi.financeUpfront)) {
      throw new Error(prefix+'this conventional product does not support an upfront mortgage insurance charge.');
    }
  });
  return snapshot;
}

saveDraft.addEventListener('click', async () => {
  if (busy) return;
  try {
    const snapshot = collectSnapshot();
    if (!snapshot) { message(status,'Fill in the marked fields before saving the draft. Explicit zero values are allowed.',true); return; }
    setBusy(true);
    const result = await request('/api/admin/draft',{snapshot});
    if (result.ok !== true) throw new Error('The server did not confirm that the draft was saved.');
    message(status,'Draft saved. Public pricing did not change.');
    await refresh();
  } catch (error) { message(status,error.message,true); }
  finally { setBusy(false); status.focus(); }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!liveEnabled || busy) return;
  try {
    const snapshot = collectSnapshot();
    if (!snapshot) { message(status,'Fill in the marked fields. Enter a number even when the value is zero.',true); return; }
    if (snapshot.parityRef.length < 6) throw new Error('Enter the lender comparison reference before publishing.');
    if (form.elements.namedItem('approval').value !== 'PUBLISH') throw new Error('Type PUBLISH exactly to confirm.');
    setBusy(true);
    message(status,'Submitting reviewed pricing…');
    const result = await request('/api/admin/publish',{snapshot,approval:'PUBLISH'});
    if (result.ok !== true) throw new Error('The server did not confirm publication. Check the current snapshot before retrying.');
    form.elements.namedItem('approval').value = '';
    message(status,'Snapshot published. The effective and expiration times above govern when quotes can use it.');
    await refresh();
  } catch (error) { message(status,error.message,true); }
  finally { setBusy(false); status.focus(); }
});

pause.addEventListener('submit', async event => {
  event.preventDefault();
  if (pause.elements.namedItem('approval').value !== 'PAUSE' || busy) return;
  setBusy(true);
  try {
    const result = await request('/api/admin/pause',{approval:'PAUSE'});
    if (result.ok !== true) throw new Error('The server did not confirm that pricing was paused. Check the current snapshot.');
    pause.reset();
    message(pauseStatus,'Live pricing paused.');
    await refresh();
  } catch (error) { message(pauseStatus,error.message,true); }
  finally { setBusy(false); }
});
addRecord();
await refresh();
