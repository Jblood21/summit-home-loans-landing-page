// Minimal stand-ins for the web classes the lead handler uses (Response, URLSearchParams), which BlueStep's
// script engine (GraalJS, no web APIs) lacks. Only what server/lead-handler.mjs calls. Everything answers at once
// (no Promises), because the BlueStep copy of the handler runs in order.
export class ShimHeaders {
  constructor(init = {}) { this.map = {}; for (const [k, v] of Object.entries(init)) this.map[k.toLowerCase()] = String(v); }
  get(name) { const v = this.map[String(name).toLowerCase()]; return v === undefined ? null : v; }
}
export class ShimResponse {
  constructor(body = '', { status = 200, headers = {} } = {}) {
    this.body = body == null ? '' : String(body); this.status = status; this.ok = status >= 200 && status < 300; this.headers = new ShimHeaders(headers);
  }
  static json(data, init = {}) { return new ShimResponse(JSON.stringify(data), { ...init, headers: { 'content-type': 'application/json', ...(init.headers || {}) } }); }
  text() { return this.body; }
  json() { return JSON.parse(this.body); }
}
export class ShimParams {
  constructor(init = {}) { this.pairs = Object.entries(init).map(([k, v]) => [k, String(v)]); }
  set(k, v) { this.pairs = this.pairs.filter(([x]) => x !== k); this.pairs.push([k, String(v)]); }
  toString() { return this.pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`.replace(/%20/g, '+')).join('&'); }
}
export class ShimRequest {
  constructor(url, { method = 'GET', headers = {}, body = '' } = {}) { this.url = url; this.method = method; this.headers = new ShimHeaders(headers); this.body = body == null ? '' : String(body); }
  text() { return this.body; }
}
