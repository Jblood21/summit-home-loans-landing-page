// Cloudflare Pages Function: POST /api/lead
// Thin wrapper; all logic lives in server/lead-handler.mjs.
// Settings: Pages project > Settings > Variables and Secrets (names in .env.example).
import {handleLead} from '../../server/lead-handler.mjs';

export async function onRequestPost({request, env}) {
  return handleLead(request, env, {ip: request.headers.get('CF-Connecting-IP') || ''});
}

export async function onRequest() {
  return new Response(JSON.stringify({ok: false, code: 'method'}), {
    status: 405, headers: {allow: 'POST', 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow'},
  });
}
