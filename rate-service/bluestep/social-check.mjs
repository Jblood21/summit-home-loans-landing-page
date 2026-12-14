// Social post wording check for the Summit SocialPostRules save rule. Flags, never blocks: a reviewer decides.
// Rules cited (Regulation Z, closed-end credit advertising):
// - 12 CFR 1026.24(c): a stated rate of finance charge must be stated as an annual percentage rate (APR).
// - 12 CFR 1026.24(d)(1)-(2): naming a down payment amount or percentage, the number of payments or repayment period,
//   a payment amount, or a finance charge amount requires the down payment, repayment terms and APR to be stated too.
const RATE = /\b\d{1,2}(?:\.\d{1,3})?\s?%/;
const APR = /\bAPR\b|annual percentage rate/i;
const TRIGGERS = [
  [/\b\d{1,2}(?:\.\d+)?\s?%\s*down\b|\bdown payment (?:of|as low as|just|only)?\s*\$?\d/i, 'down payment amount or percentage'],
  [/\$\s?\d[\d,]*(?:\.\d{2})?\s*(?:\/|per|a)\s*(?:mo|month)\b|\bmonthly payments? (?:of|as low as|from)\s*\$?\d/i, 'payment amount'],
  [/\b(?:10|15|20|25|30|40)[- ]year\b|\b\d{2,3}\s+(?:monthly\s+)?payments\b/i, 'number of payments or repayment period'],
  [/\bfinance charges? (?:of|as low as)\s*\$?\d/i, 'finance charge amount'],
];

/** Returns plain-language notes for the reviewer; empty when nothing was found. */
export function socialPostNotes(copy) {
  const text = String(copy || '');
  const notes = [];
  if (RATE.test(text) && !APR.test(text)) notes.push('States a rate without the APR (12 CFR 1026.24(c)).');
  const hits = TRIGGERS.filter(([re]) => re.test(text)).map(([, what]) => what);
  if (hits.length) notes.push(`Uses a trigger term (${hits.join(', ')}); the down payment, repayment terms and APR must also be stated (12 CFR 1026.24(d)(2)).`);
  return notes;
}
