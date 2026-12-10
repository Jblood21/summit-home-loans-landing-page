// Consent wording for every lead form. Shared by the browser (lead-capture.mjs)
// and the server function (server/lead-handler.mjs), so the text a visitor saw
// and the text recorded in HighLevel always come from the same place.
//
// Source: docs/compliance/policy-notes.md, "Consent text for forms" (Dec 7 2026).
// Dec 9 2026 (docs/alan-decisions.md): upload notice, email texts and the loan-updates text box changed.
// No lead form was live before then (LEADS_ENABLED false), so no consent record uses the earlier versions.
// Never edit a text in place. Add a new version, move `current` to it, and keep
// the old one so earlier consent records still resolve.

const privacy = {link: 'Privacy Policy', href: '/privacy-policy/'};

export const CONSENTS = {
  contact_notice: {
    kind: 'notice',
    version: 'contact-2026-12-v1',
    parts: ['By sending this form, you agree that Summit Home Loans LLC may contact you by phone or email about your question. See our ', privacy, '.'],
  },
  sms_question: {
    kind: 'checkbox',
    version: 'sms-question-2026-12-v2',
    parts: ['Text me about my question at the number above. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. Not required to get any service. ', {link: 'Disclosures', href: '/disclosures/#text-messages'}],
  },
  // Optional box like City Creek's account-notifications box. Not marketing.
  sms_loan_updates: {
    kind: 'checkbox',
    version: 'sms-loan-updates-2026-12-v1',
    parts: ['Text me about my loan at the number above: appointments, document requests and loan updates. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. Not required to get any service. ', {link: 'Disclosures', href: '/disclosures/#text-messages'}],
  },
  // Not on any form at launch (Alan, Dec 9 2026: rate updates go by email).
  sms_marketing: {
    kind: 'checkbox',
    version: 'sms-2026-12-v2',
    parts: ['I agree that Summit Home Loans LLC may send me marketing text messages, including rate updates and news, at the number above, using automated technology. Agreeing isn’t required to buy anything or get a loan. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. ', {link: 'Terms', href: '/terms-and-conditions/#messages'}, ' · ', {link: 'Privacy', href: '/privacy-policy/#your-choices'}],
  },
  upload_notice: {
    kind: 'notice',
    version: 'upload-notice-2026-12-v2',
    parts: ['Upload only documents that are yours to share. Please black out Social Security numbers and full account numbers. Files are encrypted and stored securely, and only people who need them to work on your loan can see them. Uploading doesn’t start an application or lock a rate. We keep uploads as described in our ', {link: 'document retention summary', href: '/document-retention/'}, '.'],
  },
  upload_review: {
    kind: 'checkbox',
    version: 'upload-2026-12-v1',
    parts: ['I agree that Summit Home Loans LLC may review these documents and contact me about them by phone or email.'],
  },
  newsletter: {
    kind: 'checkbox',
    version: 'newsletter-2026-12-v2',
    parts: ['Email me mortgage news and rate updates from Summit Home Loans LLC. You can unsubscribe from any email. See our ', privacy, '.'],
  },
  // {item} is the PDF's name, e.g. "the refinance checklist".
  download_email: {
    kind: 'checkbox',
    version: 'download-email-2026-12-v2',
    parts: ['Email me {item} and follow-up emails about it from Summit Home Loans LLC. You can unsubscribe from any email. See our ', privacy, '.'],
  },
  comparison_email: {
    kind: 'checkbox',
    version: 'comparison-email-2026-12-v2',
    parts: ['Email me a summary of this comparison and follow-up emails about it from Summit Home Loans LLC. You can unsubscribe from any email. See our ', privacy, '.'],
  },
  // Realtor events and training (docs/crm/events-and-training.md). Drafts, need legal checker review.
  event_rsvp_notice: {
    kind: 'notice',
    version: 'event-rsvp-2026-12-v1',
    parts: ['By registering, you agree that Summit Home Loans LLC may email you about this event (a confirmation, reminders and the materials afterward), call you if the event changes, and email you about future Realtor trainings. You can unsubscribe from any email. See our ', privacy, '.'],
  },
  sms_event_reminder: {
    kind: 'checkbox',
    version: 'sms-event-reminder-2026-12-v1',
    parts: ['Text me reminders about this event at the mobile number above: up to two texts, the day before and an hour before. Message and data rates may apply. Reply STOP to opt out, HELP for help. Not required to register. ', {link: 'Disclosures', href: '/disclosures/#text-messages'}],
  },
  training_notice: {
    kind: 'notice',
    version: 'training-download-2026-12-v1',
    parts: ['By sending this form, you agree that Summit Home Loans LLC may email you about this training and future Realtor trainings. You can unsubscribe from any email. See our ', privacy, '.'],
  },
};

const fill = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

// Plain-text version, exactly as shown on screen (links become their label).
export function consentText(key, vars) {
  const c = CONSENTS[key];
  if (!c) throw new Error('Unknown consent ' + key);
  return c.parts.map(p => (typeof p === 'string' ? fill(p, vars) : p.link)).join('');
}

export function consentVersion(key) {
  return CONSENTS[key]?.version || null;
}
