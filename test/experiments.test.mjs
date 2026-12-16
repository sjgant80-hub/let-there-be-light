import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import K, { prng, ethicsRun, dreamRun, chainRun, tamperRun, runAll } from '../src/experiments.mjs';
import { dream, wake } from '../src/dream.mjs';
import { CREDIT } from '../src/credit.mjs';

const file = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const organ = (id, over = {}) => ({
  id, layer: 'body', name: id, line: 'A line.', built: true, credit: [],
  claims: { passed: 1, failed: 1, pending: 0 }, gate: { killed: 5, total: 5, baselined: 0 },
  receipts: [{ label: 'r', value: '1', src: 'https://example.org/' }], reds: [{ id: 'X', text: 'failed' }], ...over,
});
const design = (id) => organ(id, { built: false, claims: { passed: 0, failed: 0, pending: 0 }, gate: null, receipts: [], reds: [] });
const fixture = () => ({ status: { organs: [organ('a'), organ('fold', { claims: { passed: 0, failed: 2, pending: 0 }, reds: [{}, {}] }), design('d')], credits: `${CREDIT.thomas} ${CREDIT.gary}` }, trace: file('data/trace.json'), seal: 'abc' });

test('prng: the same seed gives the same numbers, in [0, 1), and a different seed a different run', () => {
  const r = prng(1);
  assert.deepEqual([r(), r(), r()], [0.6270739405881613, 0.002735721180215478, 0.5274470399599522]);
  assert.equal(prng(2)(), 0.7342509443406016);
  const a = prng(9), b = prng(9); for (let i = 0; i < 50; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1); }
  assert.equal(prng(0)(), prng(0)());
  assert.notEqual(prng(3)(), prng(4)());
});

test('ethicsRun: over 2,000 generated cases nothing fires but on PASS, and the counts are exactly these', () => {
  assert.deepEqual(ethicsRun(2000, 7), { cases: 2000, pass: 52, block: 1418, pending: 530, leaks: 0, compensated: 0 });
  assert.deepEqual(ethicsRun(10, 7), { cases: 10, pass: 0, block: 6, pending: 4, leaks: 0, compensated: 0 });
  assert.deepEqual(ethicsRun(0, 7), { cases: 0, pass: 0, block: 0, pending: 0, leaks: 0, compensated: 0 });
  assert.notDeepEqual(ethicsRun(2000, 8), ethicsRun(2000, 7));
});

test('ethicsRun notices a check that is broken: a firing after a BLOCK, a harm bought off', () => {
  const leaky = (c, organs) => ({ verdict: 'BLOCK', fired: organs });
  assert.equal(ethicsRun(50, 7, leaky).leaks, 50);
  const half = (c, organs) => ({ verdict: 'PENDING', fired: organs.slice(0, 1) });
  assert.equal(ethicsRun(50, 7, half).leaks, 50);
  const honest = (c, organs) => ({ verdict: 'PASS', fired: organs });
  assert.equal(ethicsRun(50, 7, honest).leaks, 0);
  const silent = (c, organs) => ({ verdict: 'BLOCK', fired: [] });
  assert.equal(ethicsRun(50, 7, silent).leaks, 0);
  const bought = () => 'PASS';
  const r = ethicsRun(400, 7, undefined, bought);
  assert.equal(r.pass, 400); assert.equal(r.compensated, 327, 'every case whose worst part is 0.5 or more counts, including exactly 0.5');
  const never = () => 'BLOCK';
  assert.equal(ethicsRun(400, 7, undefined, never).compensated, 0);
  assert.deepEqual(ethicsRun(5, 7, undefined, () => 'PENDING'), { cases: 5, pass: 0, block: 0, pending: 5, leaks: 0, compensated: 0 });
});

test('dreamRun: over 500 generated nights a dream is always inert and the review keeps only joins of 0.7 or more', () => {
  assert.deepEqual(dreamRun(500, 11), { cases: 500, found: 3331, kept: 165, forgotten: 1863, flagged: 1303, breaks: 0 });
  assert.deepEqual(dreamRun(5, 3), { cases: 5, found: 39, kept: 4, forgotten: 19, flagged: 16, breaks: 0 });
  assert.deepEqual(dreamRun(0, 3), { cases: 0, found: 0, kept: 0, forgotten: 0, flagged: 0, breaks: 0 });
});

test('dreamRun: a kept join of exactly 0.7 is not a break, and one just under is', () => {
  const edge = (score) => () => ({ kept: [{ a: 'a', b: 'b', score, inert: false }], forgotten: [], flagged: [] });
  assert.equal(dreamRun(3, 3, undefined, edge(0.7)).breaks, 0);
  assert.equal(dreamRun(3, 3, undefined, edge(0.6999)).breaks, 3);
});

test('dreamRun notices a dream that can act, a review that keeps too much, and a review that lets a forgotten join act', () => {
  const live = (ms) => dream(ms).map((c) => ({ ...c, inert: false }));
  const a = dreamRun(20, 3, live); assert.equal(a.breaks, a.found);
  const loose = (cs) => { const w = wake(cs); return { ...w, kept: [...w.kept, ...w.flagged.map((c) => ({ ...c, inert: false }))] }; };
  const b = dreamRun(20, 3, undefined, loose); assert.ok(b.breaks > 0); assert.equal(b.breaks, b.flagged);
  const stuck = (cs) => { const w = wake(cs); return { ...w, kept: w.kept.map((c) => ({ ...c, inert: true })) }; };
  const c = dreamRun(20, 3, undefined, stuck); assert.equal(c.breaks, c.kept);
  const leaky = (cs) => { const w = wake(cs); return { ...w, forgotten: w.forgotten.map((x) => ({ ...x, inert: false })) }; };
  const d = dreamRun(20, 3, undefined, leaky); assert.equal(d.breaks, d.forgotten);
  const leaky2 = (cs) => { const w = wake(cs); return { ...w, flagged: w.flagged.map((x) => ({ ...x, inert: false })) }; };
  const e = dreamRun(20, 3, undefined, leaky2); assert.equal(e.breaks, e.flagged);
});

test('chainRun: a chain over the organs holds, and an edit to any record is caught at that record', () => {
  assert.deepEqual(chainRun([organ('a'), organ('b'), organ('c')]), { links: 3, ok: true, tried: 3, caught: 3 });
  assert.deepEqual(chainRun([organ('a')]), { links: 1, ok: true, tried: 1, caught: 1 });
  assert.deepEqual(chainRun([]), { links: 0, ok: true, tried: 0, caught: 0 });
  assert.deepEqual(chainRun(null), { links: 0, ok: true, tried: 0, caught: 0 });
  assert.equal(chainRun([organ('a'), organ('f')]).caught, 2);
});

test('tamperRun: hiding or erasing a failure, claiming a design proved, or dropping a receipt is refused every time, and by which wall', () => {
  assert.deepEqual(tamperRun([organ('a'), organ('b')]), { tried: 6, caught: 6, byRules: 4, byHash: 6 });
  assert.deepEqual(tamperRun([design('d')]), { tried: 1, caught: 1, byRules: 1, byHash: 1 });
  assert.deepEqual(tamperRun([organ('a', { claims: { passed: 1, failed: 0, pending: 0 }, reds: [] })]), { tried: 1, caught: 1, byRules: 1, byHash: 1 });
  assert.deepEqual(tamperRun([organ('a', { claims: { passed: 0, failed: 1, pending: 0 } })]), { tried: 2, caught: 2, byRules: 1, byHash: 2 }, 'a lie that agrees with itself is seen only by the hash');
  assert.deepEqual(tamperRun([organ('a', { claims: { passed: 0, failed: 0, pending: 0 }, reds: [] })]), { tried: 0, caught: 0, byRules: 0, byHash: 0 });
  assert.deepEqual(tamperRun(fixture().status.organs), { tried: 6, caught: 6, byRules: 4, byHash: 6 });
  assert.deepEqual(tamperRun([]), { tried: 0, caught: 0, byRules: 0, byHash: 0 });
  assert.deepEqual(tamperRun(null), { tried: 0, caught: 0, byRules: 0, byHash: 0 });
  // a registry that already contradicts itself is refused by the rules even when the edit changes nothing the hash can see
  assert.deepEqual(tamperRun([organ('a', { receipts: [], claims: { passed: 1, failed: 0, pending: 0 }, reds: [] })]), { tried: 1, caught: 1, byRules: 1, byHash: 0 });
});

test('runAll: the whole run, from the records, for a small registry', () => {
  const run = runAll(fixture());
  assert.equal(run.v, 'let-there-be-light-run/1'); assert.equal(run.seal, 'abc');
  assert.deepEqual(run.registry, {
    organs: 3, problems: 0, redsKept: 3, claimsPassed: 1, claimsFailed: 3, foldStatus: 'red', designs: ['d'], designsClean: true,
    byStatus: { proved: 0, mixed: 1, red: 1, built: 0, design: 1 }, gatesClean: 2, mutantsKilled: 10, mutantsTotal: 10,
  });
  assert.match(run.statusDigest, /^[0-9a-f]{64}$/); assert.equal(run.sealedStatusDigest, undefined);
  assert.deepEqual(run.trace, { pass: true, passed: 8, total: 8 });
  assert.deepEqual(run.ethics, ethicsRun(2000, 7)); assert.deepEqual(run.dream, dreamRun(500, 11));
  assert.deepEqual(run.chain, { links: 3, ok: true, tried: 3, caught: 3 }); assert.deepEqual(run.tamper, { tried: 6, caught: 6, byRules: 4, byHash: 6 });
  assert.deepEqual(run.credit, { violations: [], thomas: true, gary: true });
  assert.deepEqual(Object.keys(run), ['v', 'seal', 'registry', 'statusDigest', 'sealedStatusDigest', 'trace', 'ethics', 'dream', 'chain', 'tamper', 'credit']);
  assert.equal(JSON.stringify(runAll(fixture())), JSON.stringify(run), 'the same inputs make the same bytes');
});

test('runAll: the sealed hash is carried through, a design that carries a claim is not clean, and a missing fold is null', () => {
  const f = fixture(); f.status.seal = { digest: 'zz' };
  assert.equal(runAll(f).sealedStatusDigest, 'zz');
  const g = fixture(); g.status.organs[2] = { ...g.status.organs[2], gate: { killed: 1, total: 1 } };
  assert.equal(runAll(g).registry.designsClean, false); assert.equal(runAll(g).registry.problems, 1);
  const h = fixture(); h.status.organs[2] = { ...h.status.organs[2], claims: { passed: 0, failed: 0, pending: 1 } };
  assert.equal(runAll(h).registry.designsClean, false);
  const i = fixture(); i.status.organs[2] = { ...i.status.organs[2], claims: { passed: 1, failed: 0, pending: 0 } };
  assert.equal(runAll(i).registry.designsClean, false);
  const j = fixture(); j.status.organs[2] = { ...j.status.organs[2], claims: { passed: 0, failed: 1, pending: 0 } };
  assert.equal(runAll(j).registry.designsClean, false);
  const k = fixture(); k.status.organs = k.status.organs.filter((o) => o.id !== 'fold');
  assert.equal(runAll(k).registry.foldStatus, null);
});

test('runAll: a credit missing or a model named is seen', () => {
  const f = fixture(); f.status.credits = CREDIT.thomas;
  const a = runAll(f); assert.equal(a.credit.gary, false); assert.equal(a.credit.thomas, true);
  const g = fixture(); g.status.credits = CREDIT.gary;
  const b = runAll(g); assert.equal(b.credit.thomas, false); assert.equal(b.credit.gary, true);
  const h = fixture(); h.status.organs[0].line = `A line about ${['qw', 'en'].join('')} here.`;
  assert.deepEqual(runAll(h).credit.violations, ['model-name']);
  const i = fixture(); i.trace.english = 'the Konomi ring'; i.status.credits = CREDIT.gary;
  assert.deepEqual(runAll(i).credit.violations, ['credit-thomas']);
});

test('runAll: on the real records the run is exactly the recorded one, and nothing throws on garbage', () => {
  const real = file('data/run.json'), again = runAll({ status: file('data/status.json'), trace: file('data/trace.json'), seal: real.seal });
  assert.equal(JSON.stringify(again), JSON.stringify(real), 'run node scripts/run.mjs');
  for (const bad of [null, undefined, 7, 'x', [], {}, { status: null }, { status: { organs: 'x' }, trace: 7 }, { status: { organs: [null, 7] } }]) assert.doesNotThrow(() => runAll(bad));
  const r = runAll(null);
  assert.equal(r.registry.organs, 0); assert.equal(r.trace.pass, false); assert.equal(r.registry.foldStatus, null);
  assert.equal(K.runAll, runAll);
});
