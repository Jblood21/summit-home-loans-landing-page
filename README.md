# Summit Home Loans website

Private redesigned preview (v43) plus its tools. Not published.

| Command | What it does |
|---|---|
| `npm run serve` | Site at http://127.0.0.1:4173/ |
| `npm test` | Every check: links, calculators, quote engine and PDF, pricing service, admin |
| `npm run admin` | Admin site at http://127.0.0.1:4180/ (needs `SUMMIT_ADMIN_PASSWORD`, 24+ characters, set in your shell) |
| `npm run rates` | Pricing service and pricing admin at http://127.0.0.1:4178/admin (same password variable) |

- Rules for people and AI agents: `AGENTS.md`
- Launch plan: `docs/launch-plan.md` (tracked in the admin's Launch checklist)
- Improvement agents: `docs/agents.md`
- Original handoff (voice, design, journeys, page copy): `docs/handoff/`

Requires Node 22+. No install step.
