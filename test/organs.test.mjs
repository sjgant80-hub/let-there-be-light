import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { LAYERS, LAYER_NAMES, STATUSES, CREDIT_KEYS, counts, statusOf, rollup, find, problems } from '../src/organs.mjs';

const good = (over = {}) => ({
  id: 'o1', layer: 'body', name: 'One', line: 'A line.', built: true, credit: ['thomas'],
  claims: { passed: 2, failed: 1, pending: 0 }, gate: { killed: 9, total: 10, baselined: 1 },
  receipts: [{ label: 'x', value: '1', src: 'https://example.org/' }], reds: [{ id: 'C1', text: 'It failed.' }], ...over,
});
const rules = (organs) => problems(organs).map((p) => p.rule);

test('the layers, statuses and credit keys are the ones the page shows', () => {
  assert.deepEqual(LAYERS, ['body', 'mind-law', 'self', 'spine']);
  assert.deepEqual(LAYER_NAMES, { body: 'Body', 'mind-law': 'Mind-law', self: 'Self', spine: 'Spine' });
  assert.deepEqual(STATUSES, ['proved', 'mixed', 'red', 'built', 'design']);
  assert.deepEqual(CREDIT_KEYS, ['thomas', 'gary']);
  assert.equal(K.statusOf, statusOf);
});

test('counts are whole numbers from zero up and nothing else', () => {
  assert.deepEqual(counts({ claims: { passed: 3, failed: 2, pending: 1 } }), { passed: 3, failed: 2, pending: 1 });
  assert.deepEqual(counts({ claims: { passed: -1, failed: 1.5, pending: '2' } }), { passed: 0, failed: 0, pending: 0 });
  assert.deepEqual(counts({ claims: { passed: 0 } }), { passed: 0, failed: 0, pending: 0 });
  for (const bad of [null, undefined, 7, 'x', [], {}, { claims: null }]) assert.deepEqual(counts(bad), { passed: 0, failed: 0, pending: 0 });
});

test('statusOf works the status out from the records: design, built, proved, mixed, red', () => {
  const o = (built, passed, failed) => ({ built, claims: { passed, failed, pending: 0 } });
  assert.equal(statusOf(o(false, 0, 0)), 'design');
  assert.equal(statusOf(o(false, 5, 5)), 'design', 'an unbuilt organ is a design whatever it claims');
  assert.equal(statusOf(o('yes', 5, 0)), 'design', 'only true means built');
  assert.equal(statusOf(o(true, 0, 0)), 'built');
  assert.equal(statusOf(o(true, 1, 0)), 'proved');
  assert.equal(statusOf(o(true, 0, 1)), 'red');
  assert.equal(statusOf(o(true, 1, 1)), 'mixed');
  assert.equal(statusOf(o(true, 5, 3)), 'mixed');
  for (const bad of [null, undefined, 7, 'x', [], {}]) assert.equal(statusOf(bad), 'design');
});

test('rollup counts organs, statuses, layers, claims, kept reds and clean gates', () => {
  const organs = [
    good(),
    good({ id: 'o2', layer: 'spine', claims: { passed: 3, failed: 0, pending: 0 }, reds: [], gate: { killed: 4, total: 4 } }),
    good({ id: 'o3', layer: 'self', claims: { passed: 0, failed: 2, pending: 0 }, reds: [{}, {}], gate: null }),
    good({ id: 'o4', built: false, claims: { passed: 0, failed: 0, pending: 0 }, reds: [], gate: null }),
    good({ id: 'o5', layer: 'nowhere', claims: { passed: 0, failed: 0, pending: 0 }, reds: [], gate: { killed: 1, total: 2 } }),
  ];
  assert.deepEqual(rollup(organs), {
    organs: 5, byStatus: { proved: 1, mixed: 1, red: 1, built: 1, design: 1 }, byLayer: { body: 2, 'mind-law': 0, self: 1, spine: 1 },
    claimsPassed: 5, claimsFailed: 3, redsKept: 3, gatesClean: 2, mutantsKilled: 13, mutantsTotal: 14,
  });
  assert.equal(rollup([good({ gate: { killed: 0, total: 0 } })]).gatesClean, 0, 'a gate of no mutants is not clean');
  assert.equal(rollup([good({ gate: { killed: 8, total: 10, baselined: 1 } })]).gatesClean, 0, 'killed plus baselined must reach the total');
  assert.equal(rollup([good({ gate: { killed: 9, total: 10, baselined: 1 } })]).mutantsKilled, 9);
  assert.equal(rollup([]).organs, 0);
  for (const bad of [null, undefined, 7, 'x', {}, [null, 7, 'x', [], {}]]) assert.doesNotThrow(() => rollup(bad));
  assert.equal(rollup(null).organs, 0);
  assert.equal(rollup([null, 7]).byStatus.design, 2);
});

test('problems: an honest registry has none', () => {
  assert.deepEqual(problems([good(), good({ id: 'o2', claims: { passed: 0, failed: 0, pending: 0 }, reds: [], gate: null, receipts: [] }), good({ id: 'o3', built: false, claims: { passed: 0, failed: 0, pending: 0 }, reds: [], gate: null, receipts: [] })]), []);
  assert.deepEqual(problems([]), []);
  assert.deepEqual(problems(null), []);
});

test('problems: every way an organ can contradict itself is named', () => {
  assert.deepEqual(rules([good({ id: '' })]), ['id']);
  assert.deepEqual(rules([good({ id: 7 })]), ['id']);
  assert.deepEqual(rules([good(), good()]), ['id']);
  assert.deepEqual(rules([good({ layer: 'x' })]), ['layer']);
  assert.deepEqual(rules([good({ name: 1 })]), ['words']);
  assert.deepEqual(rules([good({ line: undefined })]), ['words']);
  assert.deepEqual(rules([good({ reds: [] })]), ['reds'], 'a failed claim with no red kept is hiding it');
  assert.deepEqual(rules([good({ claims: { passed: 2, failed: 0, pending: 0 } })]), ['reds'], 'a red kept for no failed claim is invented');
  assert.deepEqual(rules([good({ built: false, claims: { passed: 0, failed: 0, pending: 1 }, reds: [], gate: null })]), ['design']);
  assert.deepEqual(rules([good({ built: false, claims: { passed: 0, failed: 0, pending: 0 }, reds: [] })]), ['design']);
  assert.deepEqual(rules([good({ gate: { killed: 5, total: 10, baselined: 1 } })]), ['gate']);
  assert.deepEqual(rules([good({ receipts: [] })]), ['receipt']);
  assert.deepEqual(rules([good({ receipts: [{ label: 'x' }] })]), ['src']);
  assert.deepEqual(rules([good({ receipts: [{ label: 'x', src: '' }] })]), ['src']);
  assert.deepEqual(rules([good({ receipts: [{ label: 'x', src: null, private: true }] })]), []);
  assert.deepEqual(rules([good({ receipts: [{ label: 'x', src: null, private: 'yes' }] })]), ['src']);
  assert.deepEqual(rules([good({ credit: ['thomas', 'nobody'] })]), ['credit']);
  assert.deepEqual(problems([good({ id: 'abc', credit: ['x'] })]), [{ id: 'abc', rule: 'credit', why: 'unknown credit key x' }]);
  assert.equal(problems([good({ claims: { passed: 0, failed: 1, pending: 0 }, reds: [] })])[0].why, '1 claims failed but 0 reds are kept in words');
  assert.deepEqual(rules([good({ claims: { passed: 0, failed: 0, pending: 0 }, reds: [], receipts: [], gate: null })]), [], 'an organ with nothing claimed needs no receipt');
  for (const bad of [null, 7, 'x', [], [null], [7], [[]], [{ claims: 7 }]]) assert.doesNotThrow(() => problems(bad));
  assert.ok(problems([null]).length > 0);
});

test('nothing throws on a hostile input: a toxic getter, a circular record', () => {
  const toxic = { get id() { throw new Error('no'); }, get claims() { throw new Error('no'); }, get built() { throw new Error('no'); } };
  const loop = { id: 'l' }; loop.claims = loop; loop.receipts = [loop]; loop.reds = [loop];
  for (const bad of [toxic, loop]) { assert.doesNotThrow(() => statusOf(bad)); assert.doesNotThrow(() => rollup([bad])); assert.doesNotThrow(() => problems([bad])); }
});

test('find: words typed as a question reach the organs whose records answer it, best first, at most three', () => {
  const organs = [
    good({ id: 'fold', name: 'The fold', line: 'Composes several small models into one answer.', claims: { passed: 0, failed: 1, pending: 0 }, reds: [{ id: 'C8', text: 'It beat a plain vote by five decisions.' }] }),
    good({ id: 'tongue', name: 'The tongue', line: 'A written language of dot cells.', receipts: [{ label: 'read back exactly', src: 'x' }] }),
    good({ id: 'witness', name: 'Witness', line: 'The mutation gate.', reds: [{}], claims: { passed: 1, failed: 1, pending: 0 } }),
    good({ id: 'gep', name: 'The combiner', line: 'A design for a combiner of small models.', built: false, claims: { passed: 0, failed: 0, pending: 0 }, gate: null, reds: [] }),
  ];
  assert.deepEqual(find(organs, 'why is the fold red'), [{ id: 'fold', score: 2 }]);
  assert.deepEqual(find(organs, 'composes small models'), [{ id: 'fold', score: 3 }, { id: 'gep', score: 2 }]);
  assert.deepEqual(find(organs, 'what is a mutation gate'), [{ id: 'witness', score: 2 }]);
  assert.deepEqual(find(organs, 'READ the dot language'), [{ id: 'tongue', score: 3 }]);
  assert.deepEqual(find(organs, 'plain vote decisions'), [{ id: 'fold', score: 3 }]);
  assert.deepEqual(find(organs, 'design'), [{ id: 'gep', score: 1 }], 'the status counts as a word');
  assert.equal(find(organs, 'small models combiner composes language gate').length, 3);
  assert.deepEqual(find(organs, 'the and why'), [], 'little words alone find nothing');
  assert.deepEqual(find(organs, 'zzzz'), []); assert.deepEqual(find(organs, ''), []); assert.deepEqual(find(organs, null), []); assert.deepEqual(find(null, 'fold'), []);
  assert.deepEqual(find(organs, 'fo ld'), [], 'a word needs three letters');
  assert.deepEqual(find([null, 7], 'fold'), []);
  assert.deepEqual(find(organs, 'combiner')[0].id, 'gep');
  assert.deepEqual(find(organs, 'FOLD fold Fold'), [{ id: 'fold', score: 1 }], 'a repeated word counts once');
  assert.deepEqual(find([good({ id: 'x', name: undefined, line: undefined })], 'fold'), []);
  assert.deepEqual(find([good({ id: 'o', name: 'zz', line: 'zz', reds: [], receipts: [null], claims: { passed: 0, failed: 0, pending: 0 } })], 'proved'), []);
});
