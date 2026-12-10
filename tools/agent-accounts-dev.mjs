// Try agent accounts on this computer: npm run agents
// Starts the site preview (4173) and the portal (4185) with sign-up on. Emails are printed here, never sent.
// The key and data are temporary: stopping this deletes every test account. Use made-up details only.
import {randomBytes} from 'node:crypto';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createPortal} from '../portal/server.mjs';

// Another preview already on 4173? npm run agents -- 4183
const sitePort = String(Number(process.argv[2]) || 4173);
const dataDir = mkdtempSync(join(tmpdir(), 'summit-agents-'));
const site = spawn(process.execPath, ['tools/serve.mjs', 'dist', sitePort], {stdio: 'inherit'});
const portal = createPortal({
  encKey: randomBytes(32).toString('base64'), dataDir, siteOrigin: 'http://127.0.0.1:' + sitePort, agentAccounts: true, agentsOnly: true,
  onMail: m => console.log(`\n--- Email to ${m.to} (not sent) ---\n${m.subject}\n\n${m.text}\n---\n`),
});
portal.listen(4185, '127.0.0.1', () => console.log('Realtor sign-in page: http://127.0.0.1:' + sitePort + '/realtors/sign-in/\nPortal: http://127.0.0.1:4185/'));
process.on('exit', () => { site.kill(); rmSync(dataDir, {recursive: true, force: true}); });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));
