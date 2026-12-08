// Consent wording for every lead form. Shared by the browser (lead-capture.mjs)
// and the server function (server/lead-handler.mjs), so the text a visitor saw
// and the text recorded in HighLevel always come from the same place.
//
// Source: docs/compliance/policy-notes.md, "Consent text for forms" (Dec 7 2026).
// The two "*_email" download texts are new drafts and need counsel review.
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
    version: 'sms-question-2026-12-v1',
    parts: ['Text me about my question at the number above. Message frequency varies. Message and data rates may apply. Reply STOP to stop, HELP for help. Not required to get any service. ', {link: 'Disclosures', href: '/disclosures/#text-messages'}],
  },
  sms_marketing: {
    kind: 'checkbox',
    version: 'sms-2026-12-v1',
    parts: ['I agree that Summit Home Loans LLC may send me marketing text messages, including rate updates and news, at the number above. Texts may be sent by automated technology. Agreeing isn’t required to buy anything or get a loan. Message frequency varies. Message and data rates may apply. Reply STOP to stop, HELP for help. ', {link: 'Terms', href: '/terms-and-conditions/#messages'}, ' · ', {link: 'Privacy', href: '/privacy-policy/#your-choices'}],
  },
  upload_notice: {
    kind: 'notice',
    version: 'upload-notice-2026-12-v1',
    parts: ['Upload only documents that are yours to share. Please black out Social Security numbers and full account numbers. Files are encrypted and only Summit staff can open them. Uploading doesn’t start an application or lock a rate. We keep uploads as described in our ', {link: 'document retention summary', href: '/document-retention/'}, '.'],
  },
  upload_review: {
    kind: 'checkbox',
    version: 'upload-2026-12-v1',
    parts: ['I agree that Summit Home Loans LLC may review these documents and contact me about them by phone or email.'],
  },
  newsletter: {
    kind: 'checkbox',
    version: 'newsletter-2026-12-v1',
    parts: ['Email me Summit’s mortgage news and rate updates. You can unsubscribe from any email. See our ', privacy, '.'],
  },
  // Draft, needs counsel review. {item} is the PDF's name, e.g. "the refinance checklist".
  download_email: {
    kind: 'checkbox',
    version: 'download-email-2026-12-v1',
    parts: ['Email me {item} and up to three follow-up emails about it from Summit Home Loans LLC. You can unsubscribe from any email. See our ', privacy, '.'],
  },
  // Draft, needs counsel review.
  comparison_email: {
    kind: 'checkbox',
    version: 'comparison-email-2026-12-v1',
    parts: ['Email me a summary of this sample comparison and up to three follow-up emails about it from Summit Home Loans LLC. You can unsubscribe from any email. See our ', privacy, '.'],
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
