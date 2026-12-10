// Money fields take what people type: "$450,000", "450 000" or "450k" all become 450000
// (design review 2026-12-08, UX M7). Fields are type="text" inputmode="decimal" data-money.
// A leading minus is kept, never dropped: the field then fails its pattern check, unless it is marked
// data-money="signed" (a sale can lose money).
// Runs in the capture phase, so the page's own input/change listeners only ever read a clean number.
const AMOUNT = '(?:[0-9]+[.]?[0-9]*|[.][0-9]+)';
function clean(raw) {
  const minus = /^[\s$]*[-−–]/.test(raw) ? '-' : '';
  let s = String(raw).replace(/[^0-9.kK]/g, '');
  const thousands = /[kK]/.test(s);
  s = s.replace(/[kK]/g, '');
  const [whole, ...rest] = s.split('.');
  s = whole + (rest.length ? '.' + rest.join('') : '');
  if (thousands && s && s !== '.') s = String(Math.round(parseFloat(s) * 1000 * 100) / 100);
  return minus + s;
}
document.addEventListener('input', (event) => {
  const el = event.target;
  if (!(el instanceof HTMLInputElement) || !el.hasAttribute('data-money')) return;
  const next = clean(el.value);
  if (next !== el.value) el.value = next;
  // The pattern is checked live, so example and resume buttons that set a good value clear the error.
  if (next.startsWith('-')) {
    const signed = el.dataset.money === 'signed';
    el.pattern = (signed ? '-?' : '') + AMOUNT;
    el.title = signed ? 'Enter a number.' : 'Enter 0 or more.';
  } else if (el.hasAttribute('pattern')) {
    el.removeAttribute('pattern');
    el.removeAttribute('title');
  }
}, true);
