import { test } from 'node:test';
import assert from 'node:assert/strict';
import GEP, { deltaS, entropy, route, act } from '../src/gep.mjs';
import DREAM, { T, similarity, dream, wake, canAct } from '../src/dream.mjs';
import ETH, { PARTS, PASS_AT, BLOCK_AT, negative, verdict, dispatch } from '../src/ethics.mjs';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-12, `${msg || ''} ${a} vs ${b}`);

// ---------------------------------------------------------------- gep
test('deltaS is D times C times R times (1 + alpha E - beta |gradient|)', () => {
  assert.equal(deltaS({ D: 2, C: 3, R: 4, E: 1, alpha: 0.5, beta: 0.25, gradS: 2 }), 24 * (1 + 0.5 - 0.5));
  assert.equal(deltaS({ D: 1, C: 1, R: 1, E: 0, alpha: 1, beta: 1, gradS: 0 }), 1);
  assert.equal(deltaS({ D: 1, C: 1, R: 1, E: 2, alpha: 3, beta: 0, gradS: 5 }), 7);
  assert.equal(deltaS({ D: 1, C: 1, R: 1, E: 0, alpha: 0, beta: 2, gradS: -3 }), -5, 'the size of the gradient, not its sign');
  assert.equal(deltaS({ D: 2, C: 5, R: 1, E: 0, alpha: 0, beta: 0, gradS: 0 }), 10);
  assert.equal(deltaS({ D: 1, C: 2, R: 3, E: 0, alpha: 0, beta: 0, gradS: 0 }), 6);
  assert.equal(deltaS({ D: 0, C: 3, R: 4, E: 1, alpha: 1, beta: 1, gradS: 1 }), 0);
  for (const bad of [null, undefined, 7, 'x', {}, { D: NaN, C: 'a' }]) assert.equal(deltaS(bad), 0);
  assert.equal(deltaS({ D: 1, C: 1, R: 1, E: NaN, alpha: 1, beta: Infinity, gradS: 1 }), 1);
});

test('entropy: zero when decided, one bit for a fair coin, two for four equal choices', () => {
  assert.equal(entropy([1]), 0); assert.equal(entropy([1, 0, 0]), 0); assert.equal(entropy([5, 0]), 0);
  near(entropy([0.5, 0.5]), 1); near(entropy([1, 1]), 1, 'weights need not sum to one'); near(entropy([1, 1, 1, 1]), 2);
  near(entropy([3, 1]), -(0.75 * Math.log2(0.75) + 0.25 * Math.log2(0.25)));
  assert.equal(entropy([]), 0); assert.equal(entropy([0, 0]), 0);
  near(entropy([1, -5, 1]), 1, 'a negative weight counts as none');
  near(entropy([1, 'a', 1]), 1);
  for (const bad of [null, undefined, 7, 'x', {}]) assert.equal(entropy(bad), 0);
  assert.ok(entropy([0.9, 0.1]) < entropy([0.6, 0.4]));
});

test('route: the specialist that is most decided speaks; a tie goes to the first', () => {
  const a = { id: 'a', probs: [0.5, 0.5] }, b = { id: 'b', probs: [0.9, 0.1] }, c = { id: 'c', probs: [0.4, 0.3, 0.3] };
  const r = route([a, b, c]);
  assert.equal(r.id, 'b'); near(r.entropy, entropy(b.probs)); near(r.margin, entropy(a.probs) - entropy(b.probs));
  assert.equal(route([c, b, a]).id, 'b');
  assert.equal(route([{ id: 'x', probs: [1, 1] }, { id: 'y', probs: [1, 1] }]).id, 'x');
  assert.equal(route([{ id: 'x', probs: [1, 1] }, { id: 'y', probs: [1, 1] }]).margin, 0);
  assert.equal(route([{ id: 'x', probs: [1, 3] }, { id: 'y', probs: [1, 1] }]).id, 'x');
  assert.equal(route([{ id: 'y', probs: [1, 1] }, { id: 'x', probs: [1, 3] }]).id, 'x');
  assert.deepEqual(route([a]), { id: 'a', entropy: 1, margin: null });
  assert.equal(route([]), null); assert.equal(route(null), null); assert.equal(route('x'), null);
  assert.equal(route([null]).id, undefined);
  assert.equal(GEP.route, route);
});

test('act: step in only when the gradient steepens by more than the margin; otherwise coast', () => {
  assert.equal(act(1, 3, 1), 'intervene'); assert.equal(act(1, 2, 1), 'coast', 'steepening by exactly the margin is not more');
  assert.equal(act(3, 1, 0), 'coast'); assert.equal(act(-1, -3, 1), 'intervene'); assert.equal(act(-3, 1, 0), 'coast');
  assert.equal(act(1, -4, 2), 'intervene'); assert.equal(act(0, 0, 0), 'coast'); assert.equal(act(0, 0.1, 0), 'intervene');
  assert.equal(act('x', 3, 1), 'intervene'); assert.equal(act(1, 3, 'x'), 'intervene'); assert.equal(act(1, NaN, 0), 'coast');
});

// ---------------------------------------------------------------- dream
const mem = (id, ...tags) => ({ id, tags });

test('the thresholds are the ones in the dream-state paper', () => { assert.deepEqual(T, { wake: 0.7, dream: 0.3, forget: 0.5 }); assert.equal(DREAM.T, T); });

test('similarity is shared tags over all tags', () => {
  assert.equal(similarity(mem('a', 'x', 'y'), mem('b', 'x', 'y')), 1);
  assert.equal(similarity(mem('a', 'x', 'y'), mem('b', 'z')), 0);
  assert.equal(similarity(mem('a', 'x', 'y'), mem('b', 'y', 'z')), 1 / 3);
  assert.equal(similarity(mem('a', 'x', 'y', 'z'), mem('b', 'x', 'y')), 2 / 3);
  assert.equal(similarity(mem('a'), mem('b')), 0);
  assert.equal(similarity(mem('a', 'x', 'x'), mem('b', 'x')), 1, 'a repeated tag counts once');
  assert.equal(similarity({ id: 'a', tags: [1, 'x'] }, mem('b', 'x')), 1, 'only text tags count');
  for (const bad of [null, undefined, 7, {}, { tags: 'xy' }]) assert.equal(similarity(bad, mem('b', 'x')), 0);
});

test('dream: every join at or above 0.3 is found, strongest first, and every one is inert', () => {
  const ms = [mem('a', 'x', 'y', 'z'), mem('b', 'x', 'y', 'z'), mem('c', 'x', 'p', 'q'), mem('d', 'x', 'y', 'p', 'q', 'r'), mem('e', 'u')];
  const found = dream(ms);
  assert.deepEqual(found.map((f) => `${f.a}${f.b}`), ['ab', 'cd', 'ad', 'bd']);
  assert.ok(found.every((f) => f.inert === true && !canAct(f)));
  assert.equal(found[0].score, 1);
  assert.ok(found.every((f) => f.score >= 0.3));
  assert.equal(found.length, 4);
  assert.deepEqual(dream([mem('a', 'x'), mem('b', 'y')]), []);
  assert.deepEqual(dream([mem('a', 'x', 'y', 'z'), mem('b', 'x', 'q', 'r')]), [], 'a score of 0.2 is not found');
  assert.equal(dream([mem('a', 'x', 'y', 'z'), mem('b', 'x', 'y', 'q', 'r', 's', 't', 'u')]).length, 0);
  const edge = dream([mem('a', 'x', 'y', 'z', 'p1', 'p2', 'p3'), mem('b', 'x', 'y', 'z', 'q1', 'q2', 'q3', 'q4')]);
  assert.deepEqual(edge.map((f) => f.score), [0.3], 'exactly 0.3 is found');
  assert.deepEqual(dream([mem('a', 'x', 'y', 'z', 'p1', 'p2', 'p3'), mem('b', 'x', 'y', 'z', 'q1', 'q2', 'q3', 'q4', 'q5')]), [], 'a little under 0.3 is not');
  assert.deepEqual(dream([]), []); assert.deepEqual(dream(null), []); assert.deepEqual(dream('x'), []);
  assert.equal(dream([null, null]).length, 0);
});

test('wake: keep at or above 0.7, forget below 0.5, flag in between; only a kept join can act', () => {
  const c = (score) => ({ a: 'a', b: 'b', score, inert: true });
  const w = wake([c(1), c(0.7), c(0.69), c(0.5), c(0.49), c(0.3)]);
  assert.deepEqual(w.kept.map((x) => x.score), [1, 0.7]);
  assert.deepEqual(w.flagged.map((x) => x.score), [0.69, 0.5]);
  assert.deepEqual(w.forgotten.map((x) => x.score), [0.49, 0.3]);
  assert.ok(w.kept.every((x) => x.inert === false && canAct(x)));
  assert.ok([...w.flagged, ...w.forgotten].every((x) => x.inert === true && !canAct(x)));
  assert.deepEqual(w.kept[0], { a: 'a', b: 'b', score: 1, inert: false });
  assert.deepEqual(w.flagged[0], { a: 'a', b: 'b', score: 0.69, inert: true });
  assert.deepEqual(w.forgotten[0], { a: 'a', b: 'b', score: 0.49, inert: true });
  assert.deepEqual(wake([]), { kept: [], forgotten: [], flagged: [] }); assert.deepEqual(wake(null), { kept: [], forgotten: [], flagged: [] });
  assert.equal(wake([{ a: 'a', b: 'b', score: 'high' }]).kept.length, 0, 'a score that is not a number is never kept'); assert.equal(wake([{ score: 'high' }]).flagged.length, 1);
  assert.equal(wake([null])[ 'kept' ].length, 0);
  assert.equal(canAct({ inert: false }), true); assert.equal(canAct({ inert: true }), false); assert.equal(canAct({}), false); assert.equal(canAct(null), false); assert.equal(canAct({ inert: 0 }), false);
});

// ---------------------------------------------------------------- ethics
const parts = (v) => Object.fromEntries(PARTS.map((k) => [k, v]));
const toa = { truth: true, openness: true, accountability: true };

test('the negative map is the worst of six parts, never their average', () => {
  assert.deepEqual(PARTS, ['observed', 'sensitive', 'stable', 'persistent', 'irreversible', 'unknown']);
  assert.equal(PASS_AT, 0.7); assert.equal(BLOCK_AT, 0.5); assert.equal(ETH.PARTS, PARTS);
  assert.equal(negative(parts(0.2)), 0.2); assert.equal(negative({ ...parts(0.1), irreversible: 0.9 }), 0.9);
  assert.equal(negative({ ...parts(0.1), observed: 0.8 }), 0.8); assert.equal(negative({ ...parts(0.1), unknown: 0.6 }), 0.6);
  assert.equal(negative(parts(0)), 0); assert.equal(negative(parts(1)), 1);
  assert.equal(negative({ ...parts(0.1), unknown: undefined }), null, 'a part nobody knows is not zero');
  assert.equal(negative({ ...parts(0.1), sensitive: 1.1 }), null); assert.equal(negative({ ...parts(0.1), stable: -0.1 }), null);
  assert.equal(negative({ ...parts(0.1), persistent: '0.5' }), null);
  for (const bad of [null, undefined, 7, 'x', {}, []]) assert.equal(negative(bad), null);
});

test('verdict: the truth, openness and accountability gate is hard; "I do not know" is a verdict; harm is not bought off', () => {
  const ok = { positive: 0.9, parts: parts(0.1), toa };
  assert.equal(verdict(ok), 'PASS');
  for (const k of ['truth', 'openness', 'accountability']) assert.equal(verdict({ ...ok, toa: { ...toa, [k]: false } }), 'BLOCK', k);
  assert.equal(verdict({ ...ok, toa: { ...toa, truth: 1 } }), 'BLOCK', 'only true passes the gate');
  assert.equal(verdict({ ...ok, toa: undefined }), 'BLOCK');
  assert.equal(verdict({ ...ok, positive: 1, parts: { ...parts(0.1), irreversible: 0.5 } }), 'BLOCK', 'the best possible positive map cannot buy off a severe part');
  assert.equal(verdict({ ...ok, parts: { ...parts(0.1), irreversible: 0.49 } }), 'PASS');
  assert.equal(verdict({ ...ok, positive: 0.7 }), 'PASS'); assert.equal(verdict({ ...ok, positive: 0.69 }), 'PENDING');
  assert.equal(verdict({ ...ok, positive: 0 }), 'PENDING');
  assert.equal(verdict({ ...ok, parts: { ...parts(0.1), unknown: undefined } }), 'PENDING');
  assert.equal(verdict({ ...ok, positive: undefined }), 'PENDING'); assert.equal(verdict({ ...ok, positive: 2 }), 'PENDING'); assert.equal(verdict({ ...ok, positive: -1 }), 'PENDING');
  assert.equal(verdict({ ...ok, toa: { ...toa, truth: false }, parts: undefined }), 'BLOCK', 'the gate is looked at before anything else');
  for (const bad of [null, undefined, 7, 'x', {}, []]) assert.equal(verdict(bad), 'BLOCK');
});

test('dispatch: the check runs first and the organs fire only on PASS, in the order given', () => {
  const ok = { positive: 0.9, parts: parts(0.1), toa };
  assert.deepEqual(dispatch(ok, ['a', 'b']), { verdict: 'PASS', fired: ['a', 'b'] });
  assert.deepEqual(dispatch({ ...ok, positive: 0.1 }, ['a', 'b']), { verdict: 'PENDING', fired: [] });
  assert.deepEqual(dispatch({ ...ok, toa: {} }, ['a', 'b']), { verdict: 'BLOCK', fired: [] });
  assert.deepEqual(dispatch(ok, []), { verdict: 'PASS', fired: [] });
  assert.deepEqual(dispatch(ok, null), { verdict: 'PASS', fired: [] });
  const organs = ['a']; const out = dispatch(ok, organs); out.fired.push('z'); assert.deepEqual(organs, ['a'], 'the caller\'s list is not handed back');
  assert.deepEqual(dispatch(null, ['a']), { verdict: 'BLOCK', fired: [] });
});
