// Lead capture switch. Read docs/crm/highlevel-setup.md before changing anything here.
//
// LEADS_ENABLED stays false until Alan approves collecting personal data and
// the HighLevel account is tested end to end. While it is false, every form
// checks the fields, shows the "preview" message, and sends nothing.
// Turning it on also needs: connect-src 'self' in each form page's CSP, and
// LEADS_ENABLED=true in the server function's environment.
export const LEADS_ENABLED = false;

// Same-origin endpoint served by functions/api/lead.js (Cloudflare Pages)
// or netlify/functions/lead.mjs (Netlify). Never a HighLevel URL.
export const LEAD_ENDPOINT = '/api/lead';

export const SUMMIT_PHONE = '801-855-8535';
export const SUMMIT_TEL = 'tel:+18018558535';

// Cloudflare Turnstile site key (public). Empty = no widget.
export const TURNSTILE_SITE_KEY = '';
