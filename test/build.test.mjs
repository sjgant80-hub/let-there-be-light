import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { page, RECORDS } from '../scripts/make-page.mjs';
import { runAll } from '../src/experiments.mjs';
import { statusOf, rollup, problems } from '../src/organs.mjs';
import { scan, CREDIT } from '../src/credit.mjs';
import { digest } from '../src/spine.mjs';
import { EDGES, compass } from '../src/cube.mjs';
import { traceCheck } from '../src/dots.mjs';
import { verdicts } from '../src/claims.mjs';

const root = new URL('..', import.meta.url), ROOT = fileURLToPath(root).replace(/[\\/]$/, '');
const read = (p) => readFileSync(new URL(p, root), 'utf8').split('\r\n').join('\n');
const json = (p) => JSON.parse(read(p));
const html = read('index.html');
const status = json('data/status.json'), trace = json('data/trace.json'), run = json('data/run.json'), cube = json('data/cube.json');

test('the page carries its records inline, and each is exactly its data/ file', () => {
  const m = html.match(/const DATA = (\{[\s\S]*?\});\n/);
  assert.ok(m, 'no DATA in the page');
  const data = JSON.parse(m[1]);
  for (const [k, f] of Object.entries(RECORDS)) assert.deepEqual(data[k], existsSync(new URL(f, root)) ? json(f) : null, `${k} is not ${f}`);
  assert.ok(!html.slice(html.indexOf('<body>')).includes('</script><script'), 'a record closed the script');
});

test('the status records are sealed: the organs hash to the hash they carry, and nothing contradicts itself', () => {
  assert.equal(status.seal.digest, digest(status.organs), 'run node scripts/seal-status.mjs');
  assert.deepEqual(problems(status.organs), []);
  assert.deepEqual(status.credits, CREDIT);
});

test('the recorded run is what the sealed experiments make from the records, and every claim passes', () => {
  assert.equal(JSON.stringify(runAll({ status, trace, seal: run.seal })), JSON.stringify(run), 'run node scripts/run.mjs');
  assert.deepEqual(verdicts(run).map((v) => v.pass), Array(9).fill(true));
  const seal = JSON.parse(read('SEAL.json'));
  assert.equal(run.seal.length, 64);
  assert.ok(Object.keys(seal.files).includes('data/status.json') && Object.keys(seal.files).includes('data/trace.json'), 'the seal must freeze the records');
});

test('the traced line is the one in the emergent-language run, with its seal', () => {
  assert.equal(traceCheck(trace).pass, true);
  assert.equal(trace.sealDigest, 'cae6c03308d763b70abdea921e29d6c29e74eac0c17d339a78b6cfef2885e2e8');
  assert.equal(trace.source.repo, 'sjgant80-hub/emergent-language');
  assert.equal(trace.english, 'a hollow still gold ring');
});

test('the cube is the cube law: eight named corners and exactly the twelve cube wires', () => {
  assert.equal(cube.vertices.length, 8);
  const key = (a, b) => [a, b].sort().join('-');
  assert.deepEqual(cube.wires.map(([a, b]) => key(a, b)).sort(), EDGES.map(([a, b]) => key(a, b)).sort());
  assert.equal(new Set(cube.vertices.map((v) => v.name)).size, 8);
  assert.equal(new Set([0, 1, 2, 3, 4, 5, 6, 7].map(compass)).size, 8);
  for (const v of cube.vertices) assert.ok(v.kind === 'code' || (v.kind === 'femto' && v.lane.femto <= 100 && v.lane.frontier <= 100), v.name);
});

test('the fold is red, the designs carry nothing, and the reds the page states are the reds in the records', () => {
  const by = Object.fromEntries(status.organs.map((o) => [o.id, o]));
  assert.equal(statusOf(by.fold), 'red');
  assert.deepEqual(by.fold.reds.map((r) => r.id), ['C8', 'C9', 'C10']);
  for (const id of ['blockarray', 'gep', 'dream', 'ethics']) assert.equal(statusOf(by[id]), 'design', id);
  assert.equal(rollup(status.organs).redsKept, 19);
  for (const o of status.organs) for (const r of o.reds) assert.ok(html.includes(`${r.id}</`) || html.includes(`${r.id}`), `the page does not carry ${o.id} ${r.id}`);
  assert.match(status.inFlight[0].text, /sixth round of the fold/);
  assert.ok(html.includes('A sixth round of the fold'), 'the page says what is in flight');
});

test('nothing credited is left uncredited, and nothing private is named, anywhere a stranger can read', () => {
  const files = ['index.html', 'README.md', 'NOTICE', 'CLAIMS.md', 'data/status.json', 'data/trace.json', 'data/cube.json', 'seed.json', 'package.json'].filter((f) => existsSync(new URL(f, root)));
  for (const f of files) {
    const bad = scan(read(f)).filter((r) => !(r.rule === 'credit-gary' || r.rule === 'credit-thomas') || f === 'index.html');
    assert.deepEqual(bad, [], f);
  }
  const visible = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module">'));
  assert.ok(visible.includes(CREDIT.thomas) && visible.includes(CREDIT.gary), 'both credits are in the body');
  assert.ok(visible.includes('AI Native Solutions') && visible.includes('MIT'));
});

test('the page makes no request to anyone else: no outside script, style, image or link target is loaded', () => {
  const body = html.slice(html.indexOf('<body>'));
  assert.deepEqual([...html.matchAll(/<(?:script|link|img|iframe)\b[^>]*\s(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]).filter((u) => !/ai-nativesolutions/.test(u)), []);
  assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|importScripts/.test(body.slice(body.indexOf('const DATA'))), 'the page script makes a request');
  assert.ok(!/document\.cookie|localStorage|sessionStorage|indexedDB/.test(html), 'the page stores something');
});

test('every control the page offers is wired, every select option is a real organ, every id is used once', () => {
  const template = read('page/template.html'), app = read('page/app.js');
  for (const m of template.matchAll(/<(?:input|select)[^>]*\sid="([^"]+)"/g)) assert.ok(app.includes(`'${m[1]}'`) || app.includes(`$('${m[1]}')`), `the control #${m[1]} is not read by the page`);
  const ids = new Set(status.organs.map((o) => o.id));
  for (const m of template.match(/<select id="cheatOrgan">[\s\S]*?<\/select>/)[0].matchAll(/value="([^"]+)"/g)) assert.ok(ids.has(m[1]), `cheat option ${m[1]} is not an organ`);
  const all = [...html.slice(html.indexOf('<body>')).matchAll(/<[a-z0-9]+\b[^>]*?\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(all).size, all.length);
});

test('the page works offline and installs: the worker keeps exactly files that exist, and the manifest names the icon', () => {
  const sw = read('sw.js');
  const core = JSON.parse(sw.match(/const CORE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  for (const f of core) assert.ok(f === './' || existsSync(new URL(f, root)), `${f} is not in the repository`);
  assert.ok(core.includes('index.html'));
  const man = json('manifest.webmanifest');
  assert.equal(man.start_url, './'); assert.ok(existsSync(new URL(man.icons[0].src, root)));
  assert.ok(html.includes('rel="manifest"') && html.includes("register('sw.js')"));
});

test('the readme opens with the live page, and the built page is the build of its parts', async () => {
  assert.match(read('README.md').split('\n')[0], /^\*\*Live: https:\/\/sjgant80-hub\.github\.io\/let-there-be-light\/\*\*$/);
  assert.equal(html, await page(ROOT));
  assert.ok(readdirSync(new URL('src/', root)).every((f) => f.endsWith('.mjs')));
});
