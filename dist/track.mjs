// The only way site code reports an event. It never calls a vendor: it dispatches a "summit:track" DOM event,
// and dist/consent.mjs (only when tracking is on) checks the name and every parameter against its allowlist
// before anything reaches the dataLayer. With tracking off, opted out or under Global Privacy Control, nobody
// listens and nothing happens. Event names and parameters: docs/analytics/tag-plan.md section 4.
// Never pass anything a visitor typed: no names, emails, phone numbers, ZIPs, prices or loan amounts.

export const TRACK_EVENT = 'summit:track';

// Lead tier per form (keys of FORMS in dist/lead-forms.mjs). GTM routes conversions by tier.
export const LEAD_TIER = {
  contact: 'hot', quote_review: 'hot', reverse_mortgage: 'hot', home_plan: 'hot',
  email_comparison: 'nurture', email_download: 'nurture', newsletter: 'nurture',
  realtor_signup: 'partner', event_rsvp: 'partner', training_download: 'partner',
};

export function track(name, params = {}, doc = globalThis.document) {
  try {
    if (!doc || typeof CustomEvent === 'undefined') return;
    doc.dispatchEvent(new CustomEvent(TRACK_EVENT, {detail: {name, params}}));
  } catch { /* tracking never breaks the page */ }
}
