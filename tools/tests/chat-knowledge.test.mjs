// Tests for tools/chat/build-knowledge.mjs, the chat bot's knowledge builder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildKnowledge, htmlToText, listPages, MAX_CHARS, RATE_LIKE, ORIGIN} from '../chat/build-knowledge.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(ROOT, 'docs', 'chat', 'knowledge');
const DATE = '2000-01-01';
const files = buildKnowledge(DIST, {date: DATE});
const all = files.map((f) => f.content).join('\n');

test('skips preview, experiment and non-content pages', () => {
  const routes = listPages(DIST).map((p) => p.route);
  for (const r of routes) assert.doesNotMatch(r, /^\/(homepage-options|city-creek-examples|rocket-examples)\//, r);
  for (const r of ['/booking-preview/', '/realtors/sign-in/', '/sitemap/']) assert.ok(!routes.includes(r), r);
  assert.doesNotMatch(all, /homepage-options|city-creek-examples|rocket-examples|booking-preview/);
  for (const r of routes) assert.doesNotMatch(r, /^\/realtors\/(events|training|qr-sheet)\//, r + ' shows sample events');
  assert.doesNotMatch(all, /^Sample event$/m);
});

test('every page lands in a deliberate topic file', () => {
  const stray = files.filter((f) => f.name.startsWith('other-')).map((f) => f.name);
  assert.deepEqual(stray, [], 'new page type: add it to topicFor() in tools/chat/build-knowledge.mjs, or to a skip list');
});

test('covers the pages the bot needs most', () => {
  const urls = new Set(files.flatMap((f) => f.urls));
  for (const r of ['/', '/va-home-loans/', '/reverse-mortgage/', '/refinance/', '/client-help/', '/disclosures/', '/licensing/', '/about-us/team/', '/mortgage-loans/fha-loans/', '/utah/layton/', '/learn/self-employed-mortgage-utah/']) {
    assert.ok(urls.has(ORIGIN + r), 'missing ' + r);
  }
  const guides = fs.readdirSync(path.join(DIST, 'learn'), {withFileTypes: true}).filter((d) => d.isDirectory()).map((d) => `${ORIGIN}/learn/${d.name}/`);
  for (const g of guides) assert.ok(urls.has(g), 'missing guide ' + g);
});

test('every file is sized for the knowledge base and lists real source pages', () => {
  for (const f of files) {
    assert.ok(f.content.length <= MAX_CHARS, `${f.name} is ${f.content.length} characters`);
    assert.match(f.content, /^# .+\n/, f.name);
    assert.match(f.content, /\nSources:\n- https:\/\/summithomeloans\.com\//, f.name);
    for (const u of f.urls) {
      const route = u.slice(ORIGIN.length);
      assert.ok(fs.existsSync(path.join(DIST, route, 'index.html')), `${f.name}: ${u} has no page`);
    }
  }
  assert.equal(new Set(files.map((f) => f.name)).size, files.length, 'duplicate file names');
});

test('no markup, scripts, quote forms or sample rates reach the bot', () => {
  for (const f of files) {
    assert.doesNotMatch(f.content, /<\/?[a-z][a-z0-9]*[\s>]|function\s*\(|=>|\{\{/i, f.name + ' has markup or code');
    assert.doesNotMatch(f.content, /Estimated FICO score|Step 1 of 3|Download comparison PDF|Enable JavaScript/i, f.name + ' has quote-form text');
    assert.doesNotMatch(f.content, RATE_LIKE, f.name + ' has rate-like text');
    assert.doesNotMatch(f.content, /&[a-z]+;|&#\d+;/i, f.name + ' has undecoded entities');
  }
});

test('the rate quote pages keep their sample-only notice', () => {
  const q = files.filter((f) => f.urls.includes(ORIGIN + '/mortgage-rates/') || f.urls.includes(ORIGIN + '/'));
  assert.ok(q.length >= 2);
  for (const f of q) assert.match(f.content, /Sample pricing only..*hypothetical/, f.name);
});

test('htmlToText keeps content and drops page furniture', () => {
  const html = `<html><body><header>Menu</header><main>
    <a class="crumb" href="/learn/">Learn</a><h1>Title &amp; more</h1>
    <p>See <a href="/a/">this page</a> or call <a href="tel:+18018558535">Call Summit</a> or <a href="mailto:team@example.com">Email us</a>.</p>
    <p>Next <a href="/b/">link stays</a> too.</p>
    <form><p class="qw-local-status"><strong>Sample pricing only.</strong> Rates are hypothetical.</p><label>Estimated FICO score</label></form>
    <div hidden><p>Hidden sample 6.125% APR</p></div><div><p>Visible sibling</p></div>
    <details><summary>Question?</summary><p>Answer.</p></details>
    <ul><li>One</li><li>Two</li></ul>
    <script>var x = 1;</script><!-- <a>comment</a> -->
  </main><footer>Footer</footer></body></html>`;
  const t = htmlToText(html);
  assert.match(t, /^## Title & more/m);
  assert.match(t, /See this page or call Call Summit \(801-855-8535\) or Email us \(team@example\.com\)/);
  assert.match(t, /link stays/, 'removing one marked element must not remove other links');
  assert.match(t, /Visible sibling/);
  assert.match(t, /Sample pricing only. Rates are hypothetical./, 'a dropped quote form keeps its sample notice');
  assert.match(t, /^Q: Question\?$/m);
  assert.match(t, /^- One$/m);
  for (const gone of ['Menu', 'Footer', 'FICO', 'Hidden sample', 'var x', 'comment', 'Learn']) assert.ok(!t.includes(gone), gone);
});

test('docs/chat/knowledge matches a fresh build (rerun the builder after page changes)', () => {
  if (!fs.existsSync(OUT)) return;
  const norm = (s) => s.replace(/pages on \d{4}-\d{2}-\d{2}\./, 'pages on DATE.');
  const onDisk = fs.readdirSync(OUT).filter((n) => n.endsWith('.md') && n !== 'README.md').sort();
  assert.deepEqual(onDisk, files.map((f) => f.name).sort(), 'file list differs: run node tools/chat/build-knowledge.mjs');
  for (const f of files) assert.equal(norm(fs.readFileSync(path.join(OUT, f.name), 'utf8')), norm(f.content), `${f.name} is stale: run node tools/chat/build-knowledge.mjs`);
});

test('hand-written knowledge files cite real pages and carry no rates', () => {
  const dir = path.join(ROOT, 'docs', 'chat', 'knowledge-added');
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith('.md'))) {
    const text = fs.readFileSync(path.join(dir, name), 'utf8');
    assert.ok(text.length <= MAX_CHARS, name);
    assert.doesNotMatch(text, RATE_LIKE, name);
    const urls = [...text.matchAll(/^- (https:\/\/summithomeloans\.com\/\S*)$/gm)].map((m) => m[1]);
    assert.ok(urls.length, name + ' lists no sources');
    for (const u of urls) assert.ok(fs.existsSync(path.join(DIST, u.slice(ORIGIN.length), 'index.html')), `${name}: ${u} has no page`);
  }
});
