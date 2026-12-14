// Summit PricingSnapshot (scheduled formula, every 5 minutes, Organization record).
// Reads every Rate Sheet entry and Lender Profile, writes one Pricing Snapshot for the quote endpoint.
// The rules live in lib/snapshot-build (tested in summit-website/rate-service/bluestep/snapshot.test.mjs).
import { buildSnapshot } from './lib/snapshot-build';

const problems: string[] = [];
const rows: { status: string; sheet: unknown }[] = [];
const profiles: Record<string, unknown> = {};
let miCard: unknown = null;

try {
  sheets.forEach((entry) => {
    const status = entry.fields.status.optSelected().map((o) => o.displayName()).orElse('');
    const raw = entry.fields.sheetJson.opt().orElse('');
    if (!raw) { rows.push({ status, sheet: null }); return; }
    try { rows.push({ status, sheet: JSON.parse(raw) }); } catch (e) { problems.push(`A rate sheet entry has unreadable sheet data (${status}).`); }
  });

  lenders.forEach((entry) => {
    const id = entry.fields.lenderId.opt().orElse('').trim();
    if (!id) return;
    const raw = entry.fields.profileJson.opt().orElse('');
    try { profiles[id] = raw ? JSON.parse(raw) : {}; } catch (e) { problems.push(`Lender profile ${id}: profile data is not valid JSON.`); }
    const card = entry.fields.miCard.opt().orElse('');
    if (card) {
      // Recorded card as src/lender-facts.mjs recordMiCard() stores it: { rows: [{ fico, ltv, annualPct, variants }], ... }.
      try {
        const parsed = JSON.parse(card);
        if (parsed && Array.isArray(parsed.rows)) { if (miCard) problems.push(`Lender profile ${id}: a second MI card; this one is used.`); miCard = parsed; } else problems.push(`Lender profile ${id}: MI card has no rows.`);
      } catch (e) { problems.push(`Lender profile ${id}: MI card is not valid JSON.`); }
    }
  });

  const built = buildSnapshot({ rows, profiles, miCard, now: new Date() });
  snapshot.fields.snapshotJson.val(JSON.stringify(built.snapshot));
  snapshot.fields.builtAt.val(built.snapshot.builtAt);
  snapshot.fields.oldestSheet.val(built.oldest ?? '');
  snapshot.fields.buildProblems.val(problems.concat(built.problems).join('\n'));
  console.log(`PricingSnapshot: ${rows.length} sheet entries, ${Object.keys(profiles).length} lender profiles, ${problems.length + built.problems.length} problems.`);
} catch (e) {
  console.error(`PricingSnapshot failed: ${String(e)}`);
  B.io.printStackTrace(e);
  // Scheduled runs may leave no log, so the failure is also written where staff can see it.
  try { snapshot.fields.buildProblems.val(`Last build FAILED at ${new Date().toISOString()}: ${String(e)}. The snapshot below is from an earlier run.`); } catch (e2) { console.error(`PricingSnapshot could not record the failure: ${String(e2)}`); }
}
