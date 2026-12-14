// Every lead form on the site, in one place. Shared by the browser and the
// server function. The server only trusts its own copy: the browser sends a
// formId and field values, never tags, pipelines or HighLevel field names.
//
// Field map and tags: docs/research/realtor-tools-and-crm.md (section 2.2) and
// docs/crm/highlevel-setup.md. HighLevel targets:
//   'firstName' | 'lastName' | 'email' | 'phone' | 'postalCode'  standard contact fields
//   'custom:<key>'                                               custom contact field

// Realtor events and trainings, generated from content/events.json and content/trainings.json
// by tools/events/build-events.mjs. The server checks event and training slugs against this list.
import {EVENTS, TRAININGS} from './realtors/realtor-catalog.mjs';
export {EVENTS, TRAININGS};

export const DOWNLOADS = {
  'first-home-checklist': {
    title: 'First-home checklist', item: 'the first-home checklist',
    pdf: '/spa/downloads/first-home-checklist.pdf', tag: 'sh_download_first_home_checklist', purpose: 'Purchase',
  },
  'move-up-planning-worksheet': {
    title: 'Buy-your-next-home worksheet', item: 'the buy-your-next-home worksheet',
    pdf: '/spa/downloads/move-up-planning-worksheet.pdf', tag: 'sh_download_move_up_worksheet', purpose: 'Purchase',
  },
  'compare-loan-estimates-worksheet': {
    title: 'Compare two Loan Estimates worksheet', item: 'the Loan Estimate comparison worksheet',
    pdf: '/spa/downloads/compare-loan-estimates-worksheet.pdf', tag: 'sh_download_compare_le_worksheet', purpose: null,
  },
  'refinance-checklist': {
    title: 'Refinance checklist', item: 'the refinance checklist',
    pdf: '/spa/downloads/refinance-checklist.pdf', tag: 'sh_download_refinance_checklist', purpose: 'Refinance',
  },
  'reverse-mortgage-checklist': {
    title: 'Reverse mortgage checklist', item: 'the reverse mortgage checklist',
    pdf: '/spa/downloads/reverse-mortgage-checklist.pdf', tag: 'sh_download_reverse_checklist', purpose: 'Reverse',
  },
};

// Product ids from dist/mortgage-rates/sample-engine.mjs (checked by a test).
export const SAMPLE_LOANS = {
  FHA35: 'FHA', CONV3: 'Conventional 3% minimum', CONV5: 'Conventional 5% minimum', CONV_CUSTOM: 'Conventional custom',
  REFI_LOW_RATE: 'Lower rate, higher points', REFI_BALANCED: 'Middle rate and points', REFI_LOW_COST: 'Higher rate, no points',
};

const CREDIT = ['780+', '760–779', '740–759', '720–739', '700–719', '680–699', '660–679', '640–659', '620–639', '600–619', '599 & below', 'Not sure'];
const PROPERTY = ['Single-family home', 'Townhome', 'Condo', '2–4 unit property', 'Manufactured home', 'Other or not sure'];
const OCCUPANCY = ['Primary home', 'Second home', 'Investment property', 'Not sure yet'];
const TIMELINE = ['0–3 months', '3–6 months', '6–12 months', '12+ months', 'Just looking'];
const PURPOSE = ['Purchase', 'Refinance', 'Cash-out', 'Reverse', 'Not sure'];

// Field types: text, email, phone, zip, money, enum, list, month, bool
export const FIELDS = {
  firstName: {type: 'text', max: 60, hl: 'firstName', label: 'First name'},
  lastName: {type: 'text', max: 60, hl: 'lastName', label: 'Last name'},
  email: {type: 'email', max: 254, hl: 'email', label: 'Email'},
  phone: {type: 'phone', hl: 'phone', label: 'Phone'},
  message: {type: 'text', max: 2000, hl: 'custom:sh_message', label: 'Message'},
  loanPurpose: {type: 'enum', options: PURPOSE, hl: 'custom:sh_loan_purpose', label: 'Loan purpose'},
  timeline: {type: 'enum', options: TIMELINE, hl: 'custom:sh_timeline', label: 'Timeline'},
  hasAgent: {type: 'enum', options: ['Yes', 'No', 'Not yet'], hl: 'custom:sh_has_agent', label: 'Working with an agent'},
  // Rate comparison (wizard field names)
  purpose: {type: 'enum', options: ['purchase', 'refinance'], hl: 'custom:sh_loan_purpose', label: 'Loan purpose',
    map: v => (v === 'purchase' ? 'Purchase' : 'Refinance')},
  occupancy: {type: 'enum', options: OCCUPANCY, hl: 'custom:sh_occupancy', label: 'Occupancy'},
  firstTime: {type: 'enum', options: ['yes', 'no', 'unknown'], hl: 'custom:sh_first_time_buyer', label: 'First-time buyer',
    map: v => ({yes: 'Yes', no: 'No', unknown: 'Not sure'})[v]},
  term: {type: 'enum', options: ['30', '20', '15', '10'], hl: 'custom:sh_term_years', label: 'Term (years)'},
  zip: {type: 'zip', hl: 'custom:sh_property_zip', label: 'Property ZIP'},
  property: {type: 'enum', options: PROPERTY, hl: 'custom:sh_property_type', label: 'Property type'},
  price: {type: 'money', hl: 'custom:sh_price_or_value', label: 'Price or value'},
  funds: {type: 'money', hl: 'custom:sh_refi_cash_out', label: 'New loan amount'},
  creditBand: {type: 'enum', options: CREDIT, hl: 'custom:sh_credit_band', label: 'Credit (self-reported)'},
  loansCompared: {type: 'list', options: Object.keys(SAMPLE_LOANS), max: 3, hl: 'custom:sh_loans_compared', label: 'Sample loans compared',
    map: v => v.map(id => SAMPLE_LOANS[id])},
  // Reverse mortgage request
  mortgageBalance: {type: 'money', allowZero: true, hl: 'custom:sh_mortgage_balance', label: 'Current mortgage balance'},
  askingFor: {type: 'enum', options: ['Myself', 'A parent or family member', 'Someone else'], hl: 'custom:sh_asking_for', label: 'Asking for'},
  // Home Plan (summary only; line items stay in the browser)
  downPayment: {type: 'money', hl: 'custom:sh_down_payment', label: 'Planned down payment'},
  targetMoveDate: {type: 'month', hl: 'custom:sh_target_move_date', label: 'Target move month'},
  // Realtor partner
  brokerage: {type: 'text', max: 120, hl: 'custom:sh_brokerage', label: 'Brokerage'},
  licenseNumber: {type: 'text', max: 40, hl: 'custom:sh_license_number', label: 'License number'},
  partnerTools: {type: 'list', options: ['LoanBaseCamp', 'ARIVE portal', 'Touradoor'], max: 3, hl: 'custom:sh_partner_tools', label: 'Tools wanted'},
  // Realtor events and training. The browser sends only the slug; the server adds title and date from the catalog.
  eventSlug: {type: 'catalog', catalog: EVENTS, hl: 'custom:sh_event_slug', label: 'Event'},
  trainingSlug: {type: 'catalog', catalog: TRAININGS, hl: 'custom:sh_training_slug', label: 'Training'},
  // Email-me forms
  asset: {type: 'enum', options: Object.keys(DOWNLOADS), hl: null, label: 'Download'},
};

// required: fields that must be present. optional: fields accepted if sent.
// consents.required must be ticked (or, for notices, shown). consents.optional may be ticked.
export const FORMS = {
  newsletter: {
    source: 'newsletter signup',
    required: ['email'], optional: ['firstName'],
    consents: {required: ['newsletter'], optional: []},
    tags: ['sh_newsletter', 'consent-email-only'],
    role: 'Borrower',
  },
  email_download: {
    source: 'email me this PDF',
    required: ['firstName', 'email', 'asset'], optional: [],
    consents: {required: ['download_email'], optional: []},
    tags: ['web-lead', 'consent-email-only'],
    role: 'Borrower',
  },
  email_comparison: {
    source: 'rate comparison email',
    required: ['firstName', 'email', 'purpose', 'term', 'zip', 'property', 'price'],
    optional: ['occupancy', 'firstTime', 'funds', 'creditBand', 'loansCompared'],
    consents: {required: ['comparison_email'], optional: []},
    tags: ['web-lead', 'web-quote-wizard', 'sh_email_rate_comparison', 'consent-email-only'],
    opportunity: 'borrower', role: 'Borrower',
  },
  quote_review: {
    source: 'second opinion request',
    required: ['firstName', 'email'], optional: ['lastName', 'phone', 'message', 'loanPurpose', 'timeline'],
    consents: {required: ['contact_notice'], optional: ['sms_question', 'sms_loan_updates']},
    tags: ['web-lead', 'web-second-opinion', 'sh_second_opinion_request'],
    custom: {sh_quote_review_requested: true},
    opportunity: 'borrower', role: 'Borrower',
  },
  contact: {
    source: 'contact form',
    required: ['firstName', 'email'], optional: ['lastName', 'phone', 'message', 'loanPurpose', 'timeline', 'hasAgent'],
    consents: {required: ['contact_notice'], optional: ['sms_question', 'sms_loan_updates']},
    tags: ['web-lead', 'web-contact'],
    opportunity: 'borrower', role: 'Borrower',
  },
  reverse_mortgage: {
    source: 'reverse mortgage request',
    required: ['firstName', 'email'], optional: ['lastName', 'phone', 'zip', 'askingFor', 'price', 'mortgageBalance', 'timeline', 'message'],
    consents: {required: ['contact_notice'], optional: ['sms_question', 'sms_loan_updates']},
    tags: ['web-lead', 'web-reverse-mortgage', 'reverse'],
    custom: {sh_loan_purpose: 'Reverse'},
    opportunity: 'borrower', role: 'Borrower',
  },
  home_plan: {
    source: 'Home Plan',
    required: ['firstName', 'email'], optional: ['lastName', 'phone', 'price', 'downPayment', 'targetMoveDate', 'timeline', 'message'],
    consents: {required: ['contact_notice'], optional: ['sms_question', 'sms_loan_updates']},
    tags: ['web-lead', 'web-home-plan', 'purchase'],
    opportunity: 'borrower', role: 'Borrower',
  },
  realtor_signup: {
    source: 'Realtor partner signup',
    required: ['firstName', 'lastName', 'email', 'brokerage'], optional: ['phone', 'licenseNumber', 'partnerTools', 'message'],
    consents: {required: ['contact_notice'], optional: ['sms_question', 'sms_loan_updates']},
    tags: ['realtor-partner'],
    opportunity: 'realtor', role: 'Realtor',
  },
  // No opportunity: an RSVP or a download isn't a referral relationship (RESPA note in docs/crm/events-and-training.md).
  event_rsvp: {
    source: 'Realtor event registration',
    required: ['firstName', 'lastName', 'email', 'phone', 'brokerage', 'eventSlug'], optional: ['licenseNumber'],
    consents: {required: ['event_rsvp_notice'], optional: ['sms_event_reminder']},
    tags: ['realtor', 'event-rsvp'],
    role: 'Realtor',
  },
  training_download: {
    source: 'Realtor training materials',
    required: ['firstName', 'email', 'brokerage', 'trainingSlug'], optional: ['lastName'],
    consents: {required: ['training_notice'], optional: []},
    tags: ['realtor', 'training-download'],
    role: 'Realtor',
  },
};
