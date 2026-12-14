// Cross-site headers shared by the BlueStep endpoints the website calls from the browser (quote, lead).
/** Cross-site headers for the website's form posts: only for an allowed origin, else none. */
export function corsHeaders(origin, allowedOrigins) {
  const list = String(allowedOrigins || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin || !list.includes(origin)) return {};
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '600', Vary: 'Origin' };
}
