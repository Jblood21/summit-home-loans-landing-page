// Shared by the browser and the server: company facts, LO profile fields, caption templates and the
// advertising check. The server re-runs every check; the browser copy is only for instant feedback.

export const COMPANY=Object.freeze({name:'Summit Home Loans LLC',shortName:'Summit Home Loans',nmls:'1790749',
  site:'https://summithomeloans.com',officePhone:'801-855-8535',eho:'Equal Housing Opportunity'});

// Fields an LO may change. Everything else in content/team/<slug>.json is admin-only (NMLS, company, name,
// licensed, bookingAllowed, highlights and the preserved page markup).
export const LO_FIELDS=['photo','title','bio','phone','email','social','languages','specialties','counties'];
export const ADMIN_FIELDS=['nmls','licensed','bookingAllowed','highlights'];
export const SOCIAL_LABELS=['LinkedIn','Facebook','Instagram','YouTube','TikTok','X','Website'];
export const UTAH_COUNTIES=['Beaver','Box Elder','Cache','Carbon','Daggett','Davis','Duchesne','Emery','Garfield','Grand','Iron','Juab','Kane',
  'Millard','Morgan','Piute','Rich','Salt Lake','San Juan','Sanpete','Sevier','Summit','Tooele','Uintah','Utah','Wasatch','Washington','Wayne','Weber'];

const text=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,' ').replace(/[ \t]+/g,' ').trim().slice(0,max):'';
const list=(v,maxItems,maxLen)=>[...new Set((Array.isArray(v)?v:String(v??'').split(/[,\n]/)).map(x=>text(String(x),maxLen)).filter(Boolean))].slice(0,maxItems);

// Cleans an LO's edit. Returns {value, problems}; problems are shown to the LO and block saving.
export function cleanProfileEdit(input={}){
  const problems=[], v={};
  v.title=text(input.title,80);
  if(!v.title) problems.push('Enter your title.');
  const paras=(Array.isArray(input.bio)?input.bio:String(input.bio??'').split(/\n\s*\n/)).map(p=>text(String(p).replace(/\n/g,' '),900)).filter(Boolean);
  if(paras.length>4) problems.push('Keep your bio to 4 paragraphs.');
  v.bio=paras.slice(0,4);
  if(v.bio.join(' ').length>1600) problems.push('Keep your bio under 1,600 characters.');
  v.phone=text(input.phone,30);
  if(v.phone&&!/^\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/.test(v.phone)) problems.push('Enter the phone as 801-555-0123.');
  if(v.phone){const d=v.phone.replace(/\D/g,'').slice(-10);v.phone=`${d.slice(0,3)}-${d.slice(3,6)}-${d.slice(6)}`;}
  v.email=text(input.email,200).toLowerCase();
  if(v.email&&!/^[^\s@<>"]{1,64}@[^\s@<>"]{1,180}\.[a-z]{2,24}$/i.test(v.email)) problems.push('Check the email address.');
  v.social=[];
  for(const s of Array.isArray(input.social)?input.social.slice(0,8):[]){
    const label=text(s?.label,30), url=text(s?.url,200);
    if(!label&&!url) continue;
    if(!label){problems.push('Name the site for each social link (for example LinkedIn).');continue;}
    let ok=false;try{const u=new URL(url);ok=u.protocol==='https:'&&!u.username&&!u.password;}catch{}
    if(!ok){problems.push(`The ${label} link must start with https://.`);continue;}
    v.social.push({label,url});
  }
  v.languages=list(input.languages,8,40);
  v.specialties=list(input.specialties,10,60);
  v.counties=list(input.counties,40,40);
  return {value:v,problems};
}

// ---- Captions ----
export const firstName=p=>p.name.startsWith('David ')?p.name:p.name.split(' ')[0];
export function contactLine(p){
  const page=`${COMPANY.site}/team_member/${p.slug}/`;
  // James and anyone else without a booking path get contact only.
  return p.bookingAllowed?`Set a time with ${firstName(p)}: ${page}#meet`:`Contact ${firstName(p)}: ${page}#ask`;
}
export function disclosureLine(p){
  return [p.licensed&&p.nmls?`${p.name}, NMLS #${p.nmls}`:p.name,`${COMPANY.name}, NMLS #${COMPANY.nmls}`,COMPANY.eho].join(' | ');
}
// Template personalization: the post's text, then who to reach and how, then the required identifiers.
export function personalizeCaption(base,p){
  const phone=p.phone||COMPANY.officePhone;
  return [String(base||'').trim(),`${p.name}, ${p.title}`,`Call ${phone}`,contactLine(p),disclosureLine(p)].filter(Boolean).join('\n\n');
}

// ---- Advertising check ----
// Hard fails block export. Soft warnings let the LO export after reading them. Each finding names the words that
// set it off. Sources: Reg Z 12 CFR 1026.24(d) trigger terms (policy-notes, "Rules cited"); Utah R162-2c-301a
// (market only in Summit's name); Idaho 26-31-320 (NMLS on ads).
const NUM='\\$?\\d[\\d,]*(?:\\.\\d+)?';
const RULES=[
  {id:'down-payment',level:'hard',re:new RegExp(`(?:\\b(?:[1-9]\\d?(?:\\.\\d+)?\\s?%|${NUM.replace('\\$?','\\$')})\\s*(?:down\\b|down payment|downpayment))|(?:down ?payments? (?:of|as low as|from|only|just)\\s*(?:\\$\\d[\\d,]*|\\d+(?:\\.\\d+)?\\s?%))`,'i'),
    msg:'States a down payment amount or percentage. That is a Reg Z trigger term and needs the full disclosure (down payment, terms and APR). Remove it.'},
  {id:'payment-amount',level:'hard',re:/(?:\$\s?\d[\d,]*(?:\.\d+)?\s*(?:\/\s*mo(?:nth)?\b|a month|per month|monthly|\/month|mo\.))|(?:(?:monthly )?payments? (?:of|as low as|from|under|starting at)\s*\$\s?\d)/i,
    msg:'States a payment amount. That is a Reg Z trigger term. Remove it.'},
  {id:'term',level:'hard',re:/\b(?:\d{2,3}\s*(?:monthly\s+)?payments\b|\d{1,2}[\s-]?(?:year|yr)s?[\s-]?(?:fixed|arm|loan|mortgage|term)\b|(?:pay(?:\s+it)?\s+off|repay)\s+in\s+\d+\s*(?:years|months)|\d{2,3}[\s-]?months?\s+(?:term|loan|financing))/i,
    msg:'States the number of payments or the loan term. That is a Reg Z trigger term. Remove it.'},
  {id:'finance-charge',level:'hard',re:/\b(?:finance charges?|total (?:interest|cost of (?:the )?loan))\b[^.\n]{0,25}\$\s?\d|\$\s?\d[\d,]*\s+(?:in\s+)?(?:finance charges?|total interest)/i,
    msg:'States a finance charge. That is a Reg Z trigger term. Remove it.'},
  {id:'other-company',level:'hard',re:/\b(?:the mortgage expert|mortgage expert team|cfg|cornerstone first)\b/i,
    msg:'Names another company or brand. Loan officers market only in Summit Home Loans’ name.'},
  {id:'guarantee',level:'hard',re:/\bguarantee(?:d|s)?\b|\b(?:lowest|best)\s+(?:rates?|price|pricing|fees|costs?|payment|deal)\b|\bbeat any\b|\bno credit check\b/i,
    msg:'Makes a “guaranteed”, “lowest” or “best rate” claim Summit can’t back up. Remove it.'},
  {id:'approval',level:'soft',re:/\b(?:pre-?approv\w*|approv(?:al|ed|e)\b|qualif(?:y|ies|ied)\b|you(?:'|’)ll qualify)/i,
    msg:'Mentions approval or qualifying. Fine for “get pre-approved”, but don’t promise anyone will be approved.'},
  {id:'free',level:'soft',re:/\b(?:free|no[- ]cost|no closing costs|zero closing costs|no fees)\b/i,
    msg:'Says something is free or no-cost. Make sure it’s true for every borrower, or remove it.'},
  {id:'zero-down',level:'soft',re:/\b(?:0\s?%|zero|no)\s*(?:down\b|down payment|money down)/i,
    msg:'Mentions no down payment. Not a trigger term, but only some loans (VA, USDA) allow it. Name the program or remove it.'},
  {id:'urgency',level:'soft',re:/\b(?:act now|limited time|won(?:'|’)t last|rates? (?:are )?(?:going|about) to (?:rise|go up))\b/i,
    msg:'Pressure or rate-prediction language. Rewrite it plainly.'},
];
const RATE=/\b\d{1,2}(?:\.\d{1,3})?\s?%/g;
const near=(t,i,re,span=40)=>re.test(t.slice(Math.max(0,i-span),i+span));

export function checkCompliance(caption,p,{imageHasDisclosures=true}={}){
  const t=String(caption||''), findings=[];
  const add=(level,id,message,match='')=>findings.push({level,id,message,match:String(match).trim().slice(0,60)});
  for(const r of RULES){const m=t.match(r.re);if(m)add(r.level,r.id,r.msg,m[0]);}
  // Any percentage near rate words: no APR nearby is a hard fail; with APR it still needs review.
  for(const m of t.matchAll(RATE)){
    if(/down/i.test(t.slice(m.index,m.index+m[0].length+14))) continue; // handled as a down payment above
    if(!near(t,m.index,/\b(?:rates?|interest|fixed|arm|apr|refi|refinanc\w*|mortgage)\b/i)) continue;
    if(near(t,m.index,/\bAPR\b/,30)){
      if(!findings.some(f=>f.id==='rate-with-apr')) add('soft','rate-with-apr','Shows a rate with an APR. The rate must be current, the APR at least as prominent, it must say the rate can change, and it needs review before posting.',m[0]);
    }else if(!findings.some(f=>f.id==='rate-no-apr')) add('hard','rate-no-apr','Shows an interest rate without its APR. Remove the rate, or give it with the APR and full terms after review.',m[0]);
  }
  if(!t.includes(COMPANY.nmls)) add('hard','company-nmls',`The caption needs Summit’s company NMLS #${COMPANY.nmls}.`);
  if(p?.licensed&&p.nmls&&!new RegExp(`NMLS\\s*#?\\s*${p.nmls}\\b`).test(t)) add('hard','personal-nmls',`The caption needs your NMLS #${p.nmls}.`);
  if(p&&!p.licensed) add('soft','unlicensed',`${p.name} isn’t a licensed loan originator. Share general information and office contact only: no loan offers, terms or advice.`);
  if(p&&p.licensed&&!p.nmls) add('hard','personal-nmls','Your profile has no NMLS number. Ask the admin to add it before exporting.');
  if(!/equal housing/i.test(t)) add('soft','eho','The caption doesn’t say “Equal Housing Opportunity” (the image does).');
  if(!imageHasDisclosures) add('hard','image','The image is missing the NMLS or Equal Housing Opportunity mark.');
  if(t.length>2200) add('hard','length','Instagram captions stop at 2,200 characters. Shorten it.');
  const hard=findings.filter(f=>f.level==='hard'), soft=findings.filter(f=>f.level==='soft');
  return {ok:!hard.length,hard,soft,findings};
}
