// Minimal Microsoft Graph client for the rate sheet library (no dependencies).
// App-only sign-in (client credentials). Settings come from environment variables set in the host, never from files:
//   MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET, SP_DRIVE_ID
const GRAPH = 'https://graph.microsoft.com/v1.0';

export function graphSettings(env = process.env) {
  const need = ['MS_TENANT_ID', 'MS_CLIENT_ID', 'MS_CLIENT_SECRET', 'SP_DRIVE_ID'];
  const missing = need.filter((k) => !env[k]);
  if (missing.length) throw new Error(`Missing settings: ${missing.join(', ')}`);
  return { tenant: env.MS_TENANT_ID, clientId: env.MS_CLIENT_ID, secret: env.MS_CLIENT_SECRET, driveId: env.SP_DRIVE_ID };
}

const encodePath = (path) => path.split('/').map(encodeURIComponent).join('/');

export function createDriveClient({ tenant, clientId, secret, driveId }, { fetchImpl = fetch } = {}) {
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
  async function call(method, url, { body, headers = {}, okMissing = false } = {}) {
    const r = await fetchImpl(url.startsWith('http') ? url : `${GRAPH}${url}`, {
      method, body, headers: { Authorization: `Bearer ${await auth()}`, ...headers },
    });
    if (okMissing && r.status === 404) return null;
    if (!r.ok) throw new Error(`SharePoint ${method} failed (${r.status}): ${(await r.text()).slice(0, 200)}`);
    return r.status === 204 ? null : r.headers.get('content-type')?.includes('json') ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  const item = (path) => `/drives/${driveId}/root:/${encodePath(path)}`;
  return {
    /** Small-file upload (< 4 MB); creates missing folders; replaces a file of the same name. */
    upload: (path, bytes) => call('PUT', `${item(path)}:/content`, { body: bytes, headers: { 'Content-Type': 'application/octet-stream' } }),
    /** File bytes, or null when the file is not there. */
    download: (path) => call('GET', `${item(path)}:/content`, { okMissing: true }),
    /** Child names of a folder ([] when the folder is not there). */
    async list(path) {
      const out = [];
      let next = `${item(path)}:/children?$select=name,folder&$top=200`;
      while (next) {
        const page = await call('GET', next, { okMissing: true });
        if (!page) return out;
        for (const c of page.value) out.push({ name: c.name, isFolder: !!c.folder });
        next = page['@odata.nextLink'] ?? null;
      }
      return out;
    },
    /** Moves to the SharePoint recycle bin (recoverable for up to 93 days). */
    remove: (path) => call('DELETE', item(path), { okMissing: true }),
  };
}
