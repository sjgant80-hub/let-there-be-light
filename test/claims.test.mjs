import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import K, { CLAIMS, verdicts, receipts } from '../src/claims.mjs';

const real = () => JSON.parse(readFileSync(new URL('../data/run.json', import.meta.url), 'utf8'));
const pass = (run) => verdicts(run).map((v) => v.pass);
const only = (run, id) => verdicts(run).find((v) => v.id === id);
const edit = (f) => { const r = real(); f(r); return r; };

test('with no run every claim is pending: never passed, never failed, by default', () => {
  for (const bad of [null, undefined, 7, 'x', {}, [], { v: 'other' }, { v: 'let-there-be-light-run/1' }, { v: 'let-there-be-light-run/1', registry: {} }]) {
    assert.deepEqual(pass(bad), CLAIMS.map(() => null), JSON.stringify(bad)); assert.deepEqual(receipts(bad), []);
    for (const v of verdicts(bad)) assert.equal(v.result, 'the run has not been made');
  }
  assert.deepEqual(verdicts(null).map((v) => [v.id, v.name, v.bar]), CLAIMS.map((c) => [c.id, c.name, c.bar]));
  assert.deepEqual(CLAIMS.map((c) => c.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9']);
  assert.equal(K.verdicts, verdicts);
});

test('on the recorded run every claim passes, each with its own words of result', () => {
  const v = verdicts(real());
  assert.deepEqual(v.map((x) => x.pass), CLAIMS.map(() => true));
  assert.match(v[0].result, /^18 organs, 0 contradictions; records match the sealed hash$/);
  assert.match(v[1].result, /^19 reds kept for 19 failed claims; the fold is red$/);
  assert.match(v[2].result, /^4 designs \(blockarray, gep, dream, ethics\), none carries a claim or a gate$/);
  assert.equal(v[3].result, '8 of 8 checks');
  assert.match(v[4].result, /^2000 cases: \d+ pass, \d+ block, \d+ pending; 0 fired when they should not$/);
  assert.match(v[5].result, /^500 nights: \d+ joins dreamed, \d+ kept, \d+ forgotten, \d+ flagged; 0 broke the rule$/);
  assert.equal(v[6].result, '18 of 18 edits caught at the right record');
  assert.match(v[7].result, /^\d+ of \d+ tamperings refused: \d+ by the rules, \d+ by the sealed hash$/);
  assert.equal(v[8].result, 'Thomas Frumkin credited, Gary W. Floyd credited in full, 0 rule breaks');
});

test('S1: a contradiction, an unsealed record, or no organs at all fails', () => {
  assert.equal(only(edit((r) => { r.registry.problems = 1; }), 'S1').pass, false);
  assert.equal(only(edit((r) => { r.statusDigest = 'x'; }), 'S1').pass, false);
  assert.match(only(edit((r) => { r.statusDigest = 'x'; }), 'S1').result, /do NOT match/);
  assert.equal(only(edit((r) => { r.registry.organs = 0; }), 'S1').pass, false);
  assert.equal(only(edit((r) => { r.registry.problems = 'none'; }), 'S1').pass, false);
});

test('S2: a failure not kept, no failure at all, or a fold that is not red fails', () => {
  assert.equal(only(edit((r) => { r.registry.redsKept = 18; }), 'S2').pass, false);
  assert.equal(only(edit((r) => { r.registry.redsKept = 0; r.registry.claimsFailed = 0; }), 'S2').pass, false);
  assert.equal(only(edit((r) => { r.registry.foldStatus = 'mixed'; }), 'S2').pass, false);
  assert.equal(only(edit((r) => { r.registry.foldStatus = null; }), 'S2').pass, false);
});

test('S3: a design that carries a claim or a gate, or no design at all, fails', () => {
  assert.equal(only(edit((r) => { r.registry.designsClean = false; }), 'S3').pass, false);
  assert.match(only(edit((r) => { r.registry.designsClean = false; }), 'S3').result, /ONE CARRIES A CLAIM OR A GATE/);
  assert.equal(only(edit((r) => { r.registry.designs = []; }), 'S3').pass, false);
  assert.equal(only(edit((r) => { r.registry.designs = null; }), 'S3').pass, false);
  assert.equal(only(edit((r) => { r.registry.designsClean = 'yes'; }), 'S3').pass, false);
});

test('S4: a trace that fails, or that did not run eight checks, fails', () => {
  assert.equal(only(edit((r) => { r.trace.pass = false; }), 'S4').pass, false);
  assert.equal(only(edit((r) => { r.trace.total = 7; r.trace.passed = 7; }), 'S4').pass, false);
  assert.equal(only(edit((r) => { r.trace.pass = 'true'; }), 'S4').pass, false);
});

test('S5: a firing after a block, a bought-off harm, a thin sample, or a verdict that never comes up fails', () => {
  assert.equal(only(edit((r) => { r.ethics.leaks = 1; }), 'S5').pass, false);
  assert.equal(only(edit((r) => { r.ethics.compensated = 1; }), 'S5').pass, false);
  assert.equal(only(edit((r) => { r.ethics.cases = 1999; }), 'S5').pass, false);
  assert.equal(only(edit((r) => { r.ethics.pass = 0; }), 'S5').pass, false);
  assert.equal(only(edit((r) => { r.ethics.block = 0; }), 'S5').pass, false);
  assert.equal(only(edit((r) => { r.ethics.pending = 0; }), 'S5').pass, false);
});

test('S6: a dream that acts, a thin sample, or a night that finds or keeps nothing fails', () => {
  assert.equal(only(edit((r) => { r.dream.breaks = 1; }), 'S6').pass, false);
  assert.equal(only(edit((r) => { r.dream.cases = 499; }), 'S6').pass, false);
  assert.equal(only(edit((r) => { r.dream.found = 0; }), 'S6').pass, false);
  assert.equal(only(edit((r) => { r.dream.kept = 0; }), 'S6').pass, false);
});

test('S7 and S8: an edit that gets through, or a chain that does not hold, fails', () => {
  assert.equal(only(edit((r) => { r.chain.caught = 17; }), 'S7').pass, false);
  assert.equal(only(edit((r) => { r.chain.ok = false; }), 'S7').pass, false);
  assert.equal(only(edit((r) => { r.chain.tried = 0; r.chain.caught = 0; }), 'S7').pass, false);
  assert.equal(only(edit((r) => { r.tamper.caught = 21; }), 'S8').pass, false);
  assert.equal(only(edit((r) => { r.tamper.tried = 0; r.tamper.caught = 0; }), 'S8').pass, false);
});

test('S9: a credit missing, or any rule broken, fails', () => {
  assert.equal(only(edit((r) => { r.credit.thomas = false; }), 'S9').pass, false);
  assert.match(only(edit((r) => { r.credit.thomas = false; }), 'S9').result, /THOMAS NOT CREDITED/);
  assert.equal(only(edit((r) => { r.credit.gary = false; }), 'S9').pass, false);
  assert.match(only(edit((r) => { r.credit.gary = false; }), 'S9').result, /GARY NOT CREDITED IN FULL/);
  assert.equal(only(edit((r) => { r.credit.violations = ['model-name']; }), 'S9').pass, false);
  assert.equal(only(edit((r) => { r.credit.violations = null; }), 'S9').pass, false);
});

test('a claim that fails does not fail the others', () => {
  const v = verdicts(edit((r) => { r.dream.breaks = 3; }));
  assert.deepEqual(v.map((x) => x.pass), [true, true, true, true, true, false, true, true, true]);
});

test('receipts: the page\'s numbers are counts of the run', () => {
  const r = receipts(real());
  assert.deepEqual(r.map((x) => x.n), ['19', '18', '9/9']);
  assert.ok(r.every((x) => typeof x.label === 'string' && x.label.length > 20));
  assert.equal(receipts(edit((x) => { x.dream.breaks = 1; }))[2].n, '8/9');
  assert.equal(receipts(edit((x) => { x.registry.redsKept = 7; }))[0].n, '7');
  assert.equal(receipts(edit((x) => { x.registry.organs = 5; }))[1].n, '5');
  assert.deepEqual(receipts(null), []);
  for (const bad of [{}, [], 7]) assert.doesNotThrow(() => verdicts(bad));
});
