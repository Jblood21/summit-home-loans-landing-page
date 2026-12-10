// Optional AI caption rewrite through the Claude API, server-side only.
// Off unless ANTHROPIC_API_KEY is set in the environment. The key never reaches the browser or a file.
// Raw HTTP (fetch) on purpose: the portal has no npm dependencies.
// What is sent: the post's caption text and the LO's name and title. Never borrower data.
export const AI_MODEL='claude-sonnet-5-5';
export const ANTHROPIC_VERSION='2026-10-21';

export const SYSTEM_PROMPT=`You rewrite social media captions for a licensed mortgage loan officer at Summit Home Loans, a mortgage company in Kaysville, Utah.

Rules:
- Keep every fact in the original. Add no new facts, numbers, statistics, programs, dates or claims.
- Never mention interest rates, APRs, payment amounts, down payment amounts or percentages, loan terms (such as "30-year"), numbers of payments, finance charges or closing cost amounts. If the original has any of these, leave them out.
- Never promise approval, never say "guaranteed", "lowest", "best rate" or anything like it, and don't predict where rates are going.
- Don't name any company other than Summit Home Loans.
- Write in a plain, warm, local voice, first person as the loan officer. No hashtags unless the original has them. No emojis unless the original has them.
- Don't add a sign-off, phone number, link, NMLS number or disclosure: those are added afterwards.
- Reply with the caption text only.`;

export const aiStatus=(env=process.env)=>({on:!!env.ANTHROPIC_API_KEY,model:AI_MODEL,
  need:env.ANTHROPIC_API_KEY?null:'Set ANTHROPIC_API_KEY in the environment of the shell that starts the portal.'});

export async function rewriteCaption({caption,profile,apiKey=process.env.ANTHROPIC_API_KEY,fetchImpl=fetch,timeoutMs=45_000}){
  if(!apiKey){const e=new Error('AI rewrite is off. It needs ANTHROPIC_API_KEY.');e.off=true;throw e;}
  const res=await fetchImpl('https://api.anthropic.com/v1/messages',{
    method:'POST',
    headers:{'content-type':'application/json','x-api-key':apiKey,'anthropic-version':ANTHROPIC_VERSION,
      // Server-side fallback: if a safety classifier declines, the API retries on the fallback model it picks.
      'anthropic-beta':'server-side-fallback-2026-07-01'},
    body:JSON.stringify({
      model:AI_MODEL,max_tokens:2000,
      output_config:{effort:'low'},
      fallbacks:'default',
      system:SYSTEM_PROMPT,
      messages:[{role:'user',content:`Loan officer: ${profile.name}, ${profile.title}\n\nOriginal caption:\n${String(caption).slice(0,4000)}`}],
    }),
    signal:AbortSignal.timeout(timeoutMs),
  });
  const data=await res.json().catch(()=>null);
  if(!res.ok) throw new Error('The AI service returned an error ('+res.status+'). The caption was not changed.');
  if(data?.stop_reason==='refusal') throw new Error('The AI service declined to rewrite this caption. Edit it by hand.');
  if(data?.stop_reason==='max_tokens') throw new Error('The AI rewrite was cut off. Try a shorter caption.');
  const text=(data?.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('').trim();
  if(!text) throw new Error('The AI service returned no text. The caption was not changed.');
  return {caption:text,model:data.model||AI_MODEL};
}
