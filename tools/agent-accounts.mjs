// Site switch for Summit agent accounts. The portal has its own: AGENT_ACCOUNTS_ENABLED=true in its environment.
//
// AGENT_ACCOUNTS_ENABLED stays false until Alan approves collecting agents' personal data and the portal is hosted
// and tested (docs/portal/agent-accounts.md). The preview in dist/ shows the finished pages, with links to the local
// portal (npm run agents). While this is false the production build and the chat knowledge leave out every block
// between <!-- agent-accounts --> and <!-- /agent-accounts -->, so the live site doesn't offer accounts.
export const AGENT_ACCOUNTS_ENABLED = false;
// The portal's live address, for example https://agents.example.com (https, no path, no trailing slash).
export const AGENT_PORTAL_ORIGIN = '';

export const LOCAL_PORTAL = 'http://127.0.0.1:4185';
const BLOCK = /<!-- agent-accounts -->([\s\S]*?)<!-- \/agent-accounts -->/g;

export function applyAgentAccounts(html, {enabled = AGENT_ACCOUNTS_ENABLED, origin = AGENT_PORTAL_ORIGIN} = {}) {
  if (enabled && !/^https:\/\/[a-z0-9.-]+$/.test(origin)) throw new Error('Set AGENT_PORTAL_ORIGIN to the live https portal address before turning agent accounts on.');
  const out = html.replace(BLOCK, (m, inner) => (enabled ? inner : '')).replaceAll(LOCAL_PORTAL, () => origin);
  if (/<!-- \/?agent-accounts -->/.test(out) || (!enabled && html.replace(BLOCK, '').includes(LOCAL_PORTAL))) throw new Error('Unmatched agent-accounts marker, or a portal link outside one.');
  return out;
}
