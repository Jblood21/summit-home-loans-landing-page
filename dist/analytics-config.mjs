// Analytics and ad-tag switch. Read docs/analytics-setup.md before changing anything here.
//
// Every ID is empty until Alan sends the real one. While they are all empty:
//   - tools/build-production.mjs adds nothing to any page and leaves every CSP as it is;
//   - dist/consent.mjs (if it is loaded at all) adds no footer link and loads nothing.
// Each tool loads only when its own ID is set AND the visitor's consent state is 'on' (not opted out, no Global
// Privacy Control or Do Not Track signal). The tag plan is docs/analytics/tag-plan.md; the legal conditions are
// docs/compliance/tracking-legal-review.md.
// IDs are public (they appear in every visitor's browser), so they are safe in this file. Never put an
// API secret, a Measurement Protocol secret or a Conversions API token here.

// Google Analytics 4 measurement ID, "G-" followed by letters and numbers.
export const GA4_ID = 'G-H90YQL8882'; // Summit Home Loans account, created 2026-12-09

// Google Tag Manager web container ID, "GTM-" followed by letters and numbers. When set, consent.mjs loads only
// GTM (with Google consent mode defaults and the IDs below in the dataLayer as summit_config) and stops loading
// gtag.js and the Meta pixel itself; the container holds every vendor tag. When empty, GA4, Google Ads and Meta
// load directly as before, and Clarity, LinkedIn and Microsoft UET stay off (they load only through GTM).
// Only Alan or Dillan publishes container versions; every new tag needs a summit-legal-checker PASS first.
export const GTM_ID = 'GTM-NWFKCCML'; // Summit Home Loans container, published 2026-12-09

// Google Ads conversion ID, "AW-" followed by numbers.
export const GOOGLE_ADS_ID = '';

// Google Ads conversion labels, one per action. Each is the part after the slash in the conversion's
// "send_to" value (AW-123456789/AbCdEfGh -> 'AbCdEfGh'). An empty label means that action is not sent.
export const GOOGLE_ADS_LABELS = {
  call: '',     // a tap on a phone number
  apply: '',    // a tap on an "Apply" link
  booking: '',  // a tap on a link to book a call
  lead: '',     // a "hot" lead form accepted by the server (contact, quote review, reverse mortgage, Home Plan)
  nurture: '',  // a nurture form accepted (newsletter, "Email it to me", "Email me this comparison"); secondary
  quote: '',    // a sample quote shown in the rate tool; secondary
  partner: '',  // a Realtor signup accepted; secondary, optional
};

// Meta pixel ID, numbers only. Ads run in Meta's Housing / credit special category: the site sends
// PageView and Lead only, with no advanced matching (tracking-legal-review.md T6).
export const META_PIXEL_ID = '';

// Microsoft Clarity project ID (session recording and heat maps), letters and numbers. Loads only through GTM.
// Conditions (tracking-legal-review.md T1): Clarity project masking = Strict, no unmasking anywhere, its Google
// Analytics and Microsoft Advertising integrations off. The site also marks forms and tool results with
// data-clarity-mask. The privacy policy names Clarity.
// In the Clarity project, cookies are off and bot detection is on (Alan, 2026-12-09).
export const CLARITY_ID = 'zql9mup3ow';
// Pages where Clarity never loads: every page with a form, quote tool or calculator, plus client help and Realtor
// sign-in. Paths match from the start; '/' is the home page only. A test fails if a page with a form is missing.
export const CLARITY_OFF_PATHS = ['/', '/affordability/', '/booking-preview/', '/buy-before-you-sell/', '/buyer-resources/',
  '/client-help/', '/compare-loan-estimates/', '/first-time-buyers/', '/get-started/', '/home-plan/', '/invest/', '/mortgage-rates/',
  '/quote-review/', '/realtors/appraisal-prep/', '/realtors/events/', '/realtors/sign-in/', '/realtors/training/',
  '/refinance/', '/reverse-mortgage/'];

// LinkedIn Insight Tag partner ID, numbers only. Loads only through GTM and only on LINKEDIN_PATHS.
export const LINKEDIN_PARTNER_ID = '';
// LinkedIn conversion IDs (numbers), one per Realtor action. Empty = not sent.
export const LINKEDIN_CONVERSIONS = {
  partner_signup: '',    // /realtors/ signup accepted
  event_rsvp: '',        // Realtor event RSVP accepted
  training_download: '', // Realtor training download accepted
};
// Pages where the LinkedIn tag may run (Realtor audience only). Paths match from the start.
export const LINKEDIN_PATHS = ['/realtors/'];

// Microsoft Advertising UET tag ID, numbers only. Loads only through GTM, never on AD_FREE_PATHS. Leave empty
// unless Summit runs Microsoft Ads.
export const MS_UET_ID = '';

// Call tracking: the HighLevel number-pool (dynamic number insertion) script URL, https only. Empty = off.
// It loads only in consent state 'on', only for visitors who arrived from a paid ad (an ad click ID or a paid
// utm_medium), and never on CALL_TRACKING_OFF_PATHS. Everyone else sees the main number. Set the pool in
// HighLevel to swap only Summit's main number (tracking-legal-review.md T3).
export const CALL_TRACKING_SRC = '';
// Pages where numbers are never swapped (licensing and policy pages, tracking-legal-review.md T3).
export const CALL_TRACKING_OFF_PATHS = ['/licensing/', '/disclosures/', '/privacy-policy/', '/terms-and-conditions/'];
// Name prefix of the call-tracking cookie, so "Turn off" can clear it. Fill in once seen in the browser.
export const CALL_TRACKING_COOKIE = '';

// Pages that never load the Google Ads tag, the Meta pixel or Microsoft UET (GA4 still counts visits there). Paths
// match from the start. Empty by Alan's decision 2026-12-09 (docs/alan-decisions.md): ad tags run on every page.
export const AD_FREE_PATHS = [];

// Summit's own phone numbers. A tap on one counts as a call; on a team profile any number does. Utility, city and
// regulator numbers on other pages don't count. If call tracking goes on, add the number pool's numbers here.
export const SUMMIT_TEL = ['+18018558535'];

// Which links count as "apply" and "booking". A link counts when its address contains one of these.
export const APPLY_LINKS = ['my1003app.com'];
export const BOOKING_LINKS = ['/booking-preview/'];
