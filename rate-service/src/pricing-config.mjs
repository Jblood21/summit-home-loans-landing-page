// Phase 1 live-pricing defaults. Each is one named constant so a decision changes in one place.
// Source: docs/rate-tool/live-pricing-design.md (§3–§5, §7, §10) and live-pricing-requirements.md (Alan, 2026-12-08).
// No agency percentages, LLPAs, MIP, fees or loan limits live here: those come from dated data tables (design §3.6).

/** Lender-paid compensation added to every price, in points (% of base loan). Alan, 2026-12-08. */
export const LENDER_PAID_COMP_PCT = 2;

/** A ZIP that crosses county lines never picks a county: program variants are not applied. */
export const AMBIGUOUS_ZIP_POLICY = 'variants-not-applied';

/** Best execution at one rate: lowest closing cost (points + lender fees), then lower APR, payment, lender id. */
export const BEST_EX_TIE_BREAK = Object.freeze(['closing-cost', 'apr', 'payment', 'lender-id']);

/** A lender credit on the no-discount option is shown as 0 points and kept internal (design §5 option a). */
export const HIDE_LENDER_CREDIT = true;

/** The wizard asks a FICO band; pricing uses its lower bound. */
export const FICO_BAND_POLICY = 'lower-bound';

/** Sheets are published by a person with a typed approval; auto-publish is off. */
export const PUBLISH_MODE = 'manual';
export const AUTO_PUBLISH = false;

/** Lock period quoted, in days. */
export const DEFAULT_LOCK_DAYS = 30;

/** What the tool prices: a one-unit, single-family primary home being bought. Anything else is refused, never approximated. */
export const SUPPORTED_PURPOSES = Object.freeze(['purchase']);
export const SUPPORTED_OCCUPANCIES = Object.freeze(['primary']);
export const SUPPORTED_UNITS = Object.freeze([1]);
export const SUPPORTED_PROPERTY_TYPES = Object.freeze(['single-family']);

/** Above this loan-to-value, the standard conventional loan (3% down) is for first-time buyers only. */
export const STANDARD_97_FIRST_TIME_LTV = 95;
/** No mortgage insurance on a conventional loan at or below this loan-to-value. */
export const NO_MI_LTV = 80;
/** Conventional mortgage insurance ends when the scheduled balance reaches this share of the price (12 U.S.C. 4901(18), 4902(b)). */
export const MI_END_LTV = 78;

/** Headline selection targets, in points (design §5). */
export const HEADLINE_TARGET_PCT = 1;
export const LOWER_RATE_TARGET_PCT = 2;
/** No option costs more than this: not "lower rate", and not "balanced" (headline). */
export const LOWER_RATE_MAX_PCT = 2.25;
