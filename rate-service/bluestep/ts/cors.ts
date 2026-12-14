// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
export function corsHeaders(origin, allowedOrigins) {
const list = String(allowedOrigins || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!origin || !list.includes(origin)) return {};
return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '600', Vary: 'Origin' };
}
