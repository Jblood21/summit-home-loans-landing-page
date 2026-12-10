// Text with page positions from a PDF (no dependencies). Lender recipes read tables by position with this.
// Handles what the saved lender sheets use: Flate streams, object streams, simple and Identity-H fonts, ToUnicode
// maps, page rotation and form XObjects. Anything it can't decode throws or yields U+FFFD, which never parses as a number.
import { inflateSync } from 'node:zlib';

class Name { constructor(v) { this.v = v; } }
class Ref { constructor(n) { this.n = n; } }
class Op { constructor(v) { this.v = v; } }
const WS = /[\0\t\n\f\r ]/, DELIM = /[()<>[\]{}/%]/;
const END = Symbol('end');
const ESC = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' };

class Lexer {
  constructor(s, i = 0) { this.s = s; this.i = i; }
  skip() {
    for (;;) {
      while (this.i < this.s.length && WS.test(this.s[this.i])) this.i++;
      if (this.s[this.i] !== '%') return;
      while (this.i < this.s.length && this.s[this.i] !== '\n' && this.s[this.i] !== '\r') this.i++;
    }
  }
  string() {
    let depth = 1, out = '';
    for (this.i++; this.i < this.s.length; this.i++) {
      const c = this.s[this.i];
      if (c === '\\') {
        const e = this.s[++this.i];
        if (e >= '0' && e <= '7') {
          let oct = e;
          while (oct.length < 3 && this.s[this.i + 1] >= '0' && this.s[this.i + 1] <= '7') oct += this.s[++this.i];
          out += String.fromCharCode(parseInt(oct, 8) & 255);
        } else if (e === '\r') { if (this.s[this.i + 1] === '\n') this.i++; } else if (e !== '\n') out += ESC[e] ?? e;
        continue;
      }
      if (c === '(') depth++;
      else if (c === ')' && --depth === 0) { this.i++; return out; }
      out += c;
    }
    return out;
  }
  /** Next value: number, string, Name, array, plain object, Ref (when refs are on), Op or END. */
  next(refs = true) {
    this.skip();
    const { s } = this;
    if (this.i >= s.length) return END;
    const c = s[this.i];
    if (c === '(') return this.string();
    if (c === '/') {
      let j = this.i + 1;
      while (j < s.length && !WS.test(s[j]) && !DELIM.test(s[j])) j++;
      const raw = s.slice(this.i + 1, j);
      this.i = j;
      return new Name(raw.replace(/#([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
    }
    if (c === '<' && s[this.i + 1] === '<') {
      this.i += 2;
      const out = {};
      for (;;) {
        const k = this.next(refs);
        if (k === END || (k instanceof Op && k.v === '>>')) return out;
        if (!(k instanceof Name)) continue;
        out[k.v] = this.next(refs);
      }
    }
    if (c === '>' && s[this.i + 1] === '>') { this.i += 2; return new Op('>>'); }
    if (c === '<') {
      const j = s.indexOf('>', this.i);
      let hex = s.slice(this.i + 1, j).replace(/\s+/g, '');
      if (hex.length % 2) hex += '0';
      this.i = j + 1;
      return hex.replace(/../g, (h) => String.fromCharCode(parseInt(h, 16)));
    }
    if (c === '[') {
      this.i++;
      const out = [];
      for (;;) {
        const v = this.next(refs);
        if (v === END || (v instanceof Op && v.v === ']')) return out;
        out.push(v);
      }
    }
    if (DELIM.test(c)) { this.i++; return new Op(c); }
    let j = this.i;
    while (j < s.length && !WS.test(s[j]) && !DELIM.test(s[j])) j++;
    const word = s.slice(this.i, j);
    this.i = j;
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(word)) {
      if (refs && /^\d+$/.test(word)) {
        const m = /^\s+\d+\s+R(?![A-Za-z0-9])/.exec(s.slice(j, j + 24));
        if (m) { this.i = j + m[0].length; return new Ref(Number(word)); }
      }
      return Number(word);
    }
    if (word === 'true') return true;
    if (word === 'false') return false;
    if (word === 'null') return null;
    return new Op(word);
  }
}

function readObjects(buf) {
  const s = buf.toString('latin1');
  const objects = new Map();
  const re = /(\d+)\s+\d+\s+obj\b/g;
  for (let m; (m = re.exec(s));) {
    const lx = new Lexer(s, re.lastIndex);
    const value = lx.next();
    lx.skip();
    let stream = null;
    if (s.startsWith('stream', lx.i)) {
      let start = lx.i + 6;
      if (s[start] === '\r') start++;
      if (s[start] === '\n') start++;
      // The declared length when it lands on "endstream", otherwise the next "endstream".
      let end = typeof value?.Length === 'number' ? start + value.Length : -1;
      if (end < 0 || !/^\s*endstream/.test(s.slice(end, end + 14))) end = s.indexOf('endstream', start);
      if (end < 0) break;
      stream = buf.subarray(start, end);
      lx.i = end;
    }
    objects.set(Number(m[1]), { value, stream });
    re.lastIndex = Math.max(re.lastIndex, lx.i);
  }
  return objects;
}

function decode(obj) {
  const f = obj.value?.Filter;
  const filters = (f === undefined ? [] : Array.isArray(f) ? f : [f]).map((x) => x.v);
  if (filters.some((x) => x !== 'FlateDecode')) return null;
  return filters.reduce((b) => inflateSync(b), obj.stream).toString('latin1');
}

const utf16 = (s) => { let out = ''; for (let i = 0; i + 1 < s.length; i += 2) out += String.fromCharCode(s.charCodeAt(i) << 8 | s.charCodeAt(i + 1)); return out; };
const codeOf = (s) => [...s].reduce((n, c) => n * 256 + c.charCodeAt(0), 0);

function readToUnicode(text) {
  const map = new Map();
  const lx = new Lexer(text);
  let stack = [];
  for (let t; (t = lx.next(false)) !== END;) {
    if (!(t instanceof Op)) { stack.push(t); continue; }
    if (t.v === 'endbfchar') for (let i = 0; i + 1 < stack.length; i += 2) map.set(codeOf(stack[i]), utf16(stack[i + 1]));
    if (t.v === 'endbfrange') {
      for (let i = 0; i + 2 < stack.length; i += 3) {
        const lo = codeOf(stack[i]), hi = codeOf(stack[i + 1]), to = stack[i + 2];
        for (let c = lo; c <= hi; c++) {
          if (Array.isArray(to)) map.set(c, utf16(to[c - lo] ?? ''));
          else { const u = utf16(to); map.set(c, u.slice(0, -1) + String.fromCharCode(u.charCodeAt(u.length - 1) + c - lo)); }
        }
      }
    }
    stack = [];
  }
  return map;
}

const WIN = { 0x80: '€', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x99: '™' };
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];

/**
 * Every piece of text with its place on the page: [{ width, height, items: [{ str, x, x2, y, size }] }], one entry per page.
 * x runs left to right and y top to bottom, in points, as the page is viewed (rotation applied); y is the text baseline.
 */
export function pdfPages(buf) {
  const objects = readObjects(buf);
  const get = (v) => { for (let n = 0; v instanceof Ref && n < 20; n++) v = objects.get(v.n)?.value ?? null; return v; };
  for (const obj of [...objects.values()]) {
    if (obj.value?.Type?.v !== 'ObjStm') continue;
    const text = decode(obj);
    if (text === null) continue;
    const head = new Lexer(text), first = get(obj.value.First), count = get(obj.value.N);
    for (let k = 0; k < count; k++) {
      const id = head.next(false), at = head.next(false);
      if (!objects.has(id)) objects.set(id, { value: new Lexer(text, first + at).next(), stream: null });
    }
  }
  const catalog = [...objects.values()].find((o) => o.value?.Type?.v === 'Catalog')?.value;
  if (!catalog) throw new Error('PDF has no page list');

  const fonts = new Map();
  function font(ref) {
    const key = ref instanceof Ref ? ref.n : ref;
    if (fonts.has(key)) return fonts.get(key);
    const f = get(ref) ?? {};
    const uni = f.ToUnicode instanceof Ref ? readToUnicode(decode(objects.get(f.ToUnicode.n)) ?? '') : null;
    const wide = f.Subtype?.v === 'Type0';
    const widths = new Map();
    let fallback = 0;
    if (wide) {
      const d = get(get(f.DescendantFonts)[0]);
      fallback = get(d.DW) ?? 1000;
      const w = get(d.W) ?? [];
      for (let i = 0; i < w.length;) {
        const a = get(w[i]), b = get(w[i + 1]);
        if (Array.isArray(b)) { b.forEach((x, k) => widths.set(a + k, get(x))); i += 2; } else { for (let c = a; c <= b; c++) widths.set(c, get(w[i + 2])); i += 3; }
      }
    } else {
      const first = get(f.FirstChar) ?? 0;
      (get(f.Widths) ?? []).forEach((x, k) => widths.set(first + k, get(x)));
      fallback = 500;
    }
    const out = {
      glyphs(s) {
        const g = [];
        for (let i = 0; i < s.length; i += wide ? 2 : 1) {
          const c = wide ? s.charCodeAt(i) << 8 | s.charCodeAt(i + 1) : s.charCodeAt(i);
          g.push({ str: uni?.get(c) ?? (wide ? '�' : WIN[c] ?? String.fromCharCode(c)), w: (widths.get(c) ?? fallback) / 1000, space: !wide && c === 32 });
        }
        return g;
      },
    };
    fonts.set(key, out);
    return out;
  }

  function run(content, resources, base, place, items, depth = 0) {
    const lx = new Lexer(content);
    let g = { ctm: base, font: null, size: 0, tc: 0, tw: 0, th: 1, tl: 0, rise: 0 };
    const saved = [];
    let tm = [1, 0, 0, 1, 0, 0], line = tm, args = [];
    const move = (x, y) => { line = mul([1, 0, 0, 1, x, y], line); tm = line; };
    const show = (parts) => {
      if (!g.font) return;
      let str = '', from = null, to = null;
      const at = () => { const m = mul(mul([g.size * g.th, 0, 0, g.size, 0, g.rise], tm), g.ctm); return place(m[4], m[5]); };
      const scale = () => { const m = mul(tm, g.ctm); return Math.abs(g.size) * Math.hypot(m[2], m[3]); };
      const flush = () => { if (str.trim()) items.push({ str: str.trim(), x: from[0], x2: to[0], y: from[1], size: scale() }); str = ''; from = null; };
      for (const p of parts) {
        if (typeof p === 'number') {
          // A jump wider than a space is a new cell or word group, not kerning.
          if (p < -600) flush();
          tm = mul([1, 0, 0, 1, -p / 1000 * g.size * g.th, 0], tm);
          continue;
        }
        if (typeof p !== 'string') continue;
        for (const ch of g.font.glyphs(p)) {
          if (from === null && ch.str.trim()) from = at();
          tm = mul([1, 0, 0, 1, (ch.w * g.size + g.tc + (ch.space ? g.tw : 0)) * g.th, 0], tm);
          if (from !== null) str += ch.str;
          if (ch.str.trim()) to = at();
        }
      }
      flush();
    };
    for (let t; (t = lx.next(false)) !== END;) {
      if (!(t instanceof Op)) { args.push(t); continue; }
      const a = args;
      args = [];
      switch (t.v) {
        case 'q': saved.push({ ...g }); break;
        case 'Q': if (saved.length) g = saved.pop(); break;
        case 'cm': g.ctm = mul(a, g.ctm); break;
        case 'BT': tm = line = [1, 0, 0, 1, 0, 0]; break;
        case 'Tf': g.font = font(get(resources.Font)?.[a[0].v]); g.size = a[1]; break;
        case 'Tc': g.tc = a[0]; break;
        case 'Tw': g.tw = a[0]; break;
        case 'Tz': g.th = a[0] / 100; break;
        case 'TL': g.tl = a[0]; break;
        case 'Ts': g.rise = a[0]; break;
        case 'Td': move(a[0], a[1]); break;
        case 'TD': g.tl = -a[1]; move(a[0], a[1]); break;
        case 'Tm': tm = line = a; break;
        case 'T*': move(0, -g.tl); break;
        case 'Tj': show(a); break;
        case 'TJ': show(a[0] ?? []); break;
        case "'": move(0, -g.tl); show(a); break;
        case '"': g.tw = a[0]; g.tc = a[1]; move(0, -g.tl); show([a[2]]); break;
        case 'BI': { const end = /\sEI(?=\s)/g; end.lastIndex = lx.i; const m = end.exec(content); lx.i = m ? end.lastIndex : content.length; break; }
        case 'Do': {
          const ref = get(resources.XObject)?.[a[0]?.v];
          const obj = ref instanceof Ref ? objects.get(ref.n) : null;
          if (obj?.value?.Subtype?.v !== 'Form' || depth > 8) break;
          const text = decode(obj);
          if (text === null) throw new Error('PDF page content uses an unsupported filter');
          run(text, get(obj.value.Resources) ?? resources, mul(get(obj.value.Matrix) ?? [1, 0, 0, 1, 0, 0], g.ctm), place, items, depth + 1);
          break;
        }
        default:
      }
    }
  }

  const pages = [];
  (function walk(ref, inherited) {
    const node = get(ref);
    if (!node) throw new Error('PDF page list is damaged');
    const own = { ...inherited };
    for (const k of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) if (node[k] !== undefined) own[k] = get(node[k]);
    if (node.Type?.v === 'Pages') { for (const kid of get(node.Kids)) walk(kid, own); return; }
    const [x0, y0, x1, y1] = (own.CropBox ?? own.MediaBox).map(get);
    const turn = (((own.Rotate ?? 0) % 360) + 360) % 360;
    const place = { 0: (x, y) => [x - x0, y1 - y], 90: (x, y) => [y - y0, x - x0], 180: (x, y) => [x1 - x, y - y0], 270: (x, y) => [y1 - y, x1 - x] }[turn];
    const items = [];
    const contents = [node.Contents].flat().flatMap((c) => { const v = get(c); return Array.isArray(v) ? v : [c]; });
    const text = contents.filter((c) => c instanceof Ref).map((c) => {
      const d = decode(objects.get(c.n));
      if (d === null) throw new Error('PDF page content uses an unsupported filter');
      return d;
    }).join('\n');
    run(text, own.Resources ?? {}, [1, 0, 0, 1, 0, 0], place, items);
    const side = turn % 180 !== 0;
    pages.push({ width: side ? y1 - y0 : x1 - x0, height: side ? x1 - x0 : y1 - y0, items });
  })(catalog.Pages, {});
  return pages;
}

/** Joins text drawn one letter at a time (Provident) into cells: touching pieces join, a word gap adds a space, a wider gap starts a new cell. */
export function joinCells(items) {
  const out = [];
  for (const row of pageRows(items, 1)) {
    let cell = null;
    for (const it of row.items) {
      const gap = cell ? it.x - cell.x2 : Infinity;
      if (cell && gap < it.size * 0.45) { cell.str += (gap > it.size * 0.15 ? ' ' : '') + it.str; cell.x2 = Math.max(cell.x2, it.x2); } else { cell = { ...it }; out.push(cell); }
    }
  }
  for (const c of out) c.str = c.str.normalize('NFKC');
  return out;
}

/** Items grouped into visual rows (baselines within `tolerance` points), top to bottom, each sorted left to right. */
export function pageRows(items, tolerance = 2) {
  const rows = [];
  for (const it of [...items].sort((a, b) => a.y - b.y)) {
    const row = rows.at(-1);
    if (row && it.y - row.y <= tolerance) row.items.push(it); else rows.push({ y: it.y, items: [it] });
  }
  for (const r of rows) { r.items.sort((a, b) => a.x - b.x); r.text = r.items.map((i) => i.str).join(' ').replace(/\s+/g, ' '); }
  return rows;
}
