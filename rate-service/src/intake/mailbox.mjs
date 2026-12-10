// Reads the rate sheet mailbox through Microsoft Graph (app-only sign-in, no dependencies).
// The mailbox is the Summit Rate Sheets Microsoft 365 group (summitratesheets@summithomeloans.com); lender emails
// arrive there directly or through Outlook forwarding rules. Group mail is read as conversation threads and posts.
// Permission needed on the Microsoft app: Group-Conversation.Read.All (application), admin consented.
// Settings come from the host's environment, never from files:
//   MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET, MAIL_GROUP_ID
const GRAPH = 'https://graph.microsoft.com/v1.0';

export function mailSettings(env = process.env) {
  const need = ['MS_TENANT_ID', 'MS_CLIENT_ID', 'MS_CLIENT_SECRET', 'MAIL_GROUP_ID'];
  const missing = need.filter((k) => !env[k]);
  if (missing.length === need.length) return null; // mailbox not set up yet: pickup runs without it
  if (missing.length) throw new Error(`Missing mailbox settings: ${missing.join(', ')}`);
  return { tenant: env.MS_TENANT_ID, clientId: env.MS_CLIENT_ID, secret: env.MS_CLIENT_SECRET, groupId: env.MAIL_GROUP_ID };
}

/** Plain text from an HTML email body: tags dropped, entities for &, <, >, quotes and spaces decoded. Links kept as "text (url)". */
export function htmlToText(html = '') {
  return html
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => `${text.replace(/<[^>]+>/g, '')} (${href.replace(/&amp;/g, '&')})`)
    .replace(/<(br|\/p|\/div|\/tr|\/h\d)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export function createMailClient({ tenant, clientId, secret, groupId }, { fetchImpl = fetch } = {}) {
  let token = null;
  async function auth() {
    if (token && token.until > Date.now() + 60_000) return token.value;
    const r = await fetchImpl(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: secret, scope: 'https://graph.microsoft.com/.default', grant_type: 'client_credentials' }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error(`Microsoft sign-in failed (${r.status} ${j.error ?? ''})`);
    token = { value: j.access_token, until: Date.now() + (j.expires_in ?? 3600) * 1000 };
    return token.value;
  }
  async function get(url) {
    const r = await fetchImpl(url.startsWith('http') ? url : `${GRAPH}${url}`, { headers: { Authorization: `Bearer ${await auth()}` } });
    if (!r.ok) throw new Error(`Mailbox read failed (${r.status}): ${(await r.text()).slice(0, 200)}`);
    return r.json();
  }
  async function all(url) {
    const out = [];
    for (let next = url; next;) {
      const page = await get(next);
      out.push(...(page.value ?? []));
      next = page['@odata.nextLink'] ?? null;
    }
    return out;
  }
  const g = encodeURIComponent(groupId);
  return {
    /** Posts received after `since` (ISO time), oldest first: { id, subject, receivedAt, from, text, attachments: [{ name, contentType, bytes }] }. */
    async newPosts(since) {
      const sinceMs = Date.parse(since);
      const threads = (await all(`/groups/${g}/threads?$select=id,topic,lastDeliveredDateTime&$top=50`))
        .filter((t) => Date.parse(t.lastDeliveredDateTime) > sinceMs);
      const posts = [];
      for (const t of threads) {
        const list = await all(`/groups/${g}/threads/${encodeURIComponent(t.id)}/posts?$select=id,receivedDateTime,from,body,hasAttachments&$expand=attachments`);
        for (const p of list) {
          if (!(Date.parse(p.receivedDateTime) > sinceMs)) continue;
          posts.push({
            id: p.id,
            subject: t.topic ?? '',
            receivedAt: p.receivedDateTime,
            from: p.from?.emailAddress?.address ?? '',
            text: p.body?.contentType === 'html' ? htmlToText(p.body.content) : (p.body?.content ?? ''),
            attachments: (p.attachments ?? [])
              .filter((a) => a['@odata.type'] === '#microsoft.graph.fileAttachment' && a.contentBytes)
              .map((a) => ({ name: a.name, contentType: a.contentType, bytes: Buffer.from(a.contentBytes, 'base64') })),
          });
        }
      }
      return posts.sort((a, b) => Date.parse(a.receivedAt) - Date.parse(b.receivedAt));
    },
  };
}
