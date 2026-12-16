import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { vertex, compass, EDGES, opposite, neighbours, nodes, rotate, project } from '../src/cube.mjs';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg || ''} ${a} vs ${b}`);

test('eight corners, named by compass, at the eight corners of a cube', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(compass), ['SWD', 'SED', 'NWD', 'NED', 'SWU', 'SEU', 'NWU', 'NEU']);
  assert.deepEqual(vertex(0), [-1, -1, -1]); assert.deepEqual(vertex(7), [1, 1, 1]);
  assert.deepEqual(vertex(1), [1, -1, -1]); assert.deepEqual(vertex(2), [-1, 1, -1]); assert.deepEqual(vertex(4), [-1, -1, 1]);
  assert.deepEqual(vertex(5), [1, -1, 1]); assert.deepEqual(vertex(6), [-1, 1, 1]); assert.deepEqual(vertex(3), [1, 1, -1]);
  assert.equal(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((i) => vertex(i).join())).size, 8);
  for (const bad of [1.5, '3', null, undefined, {}, NaN]) { assert.equal(compass(bad), 'SWD'); assert.deepEqual(vertex(bad), [-1, -1, -1]); }
  assert.equal(compass(8), 'SWD'); assert.equal(compass(9), 'SED'); assert.equal(compass(-1), 'NEU'); assert.deepEqual(vertex(15), [1, 1, 1]);
  assert.equal(opposite(8), 7); assert.equal(opposite(-1), 0); assert.deepEqual(neighbours(8), [1, 2, 4]); assert.deepEqual(neighbours(15), [6, 5, 3]);
});

test('twelve edges, each between corners one step apart; each corner has three neighbours and one far corner', () => {
  assert.equal(EDGES.length, 12);
  assert.deepEqual(EDGES, [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]);
  for (const [i, j] of EDGES) { const d = vertex(i).filter((x, k) => x !== vertex(j)[k]).length; assert.equal(d, 1); }
  for (let i = 0; i < 8; i++) {
    assert.equal(neighbours(i).length, 3);
    for (const n of neighbours(i)) assert.ok(EDGES.some(([a, b]) => (a === i && b === n) || (a === n && b === i)));
    assert.deepEqual(vertex(opposite(i)), vertex(i).map((x) => -x));
    assert.equal(opposite(opposite(i)), i);
  }
  assert.deepEqual(neighbours(0), [1, 2, 4]); assert.deepEqual(neighbours(7), [6, 5, 3]);
  assert.equal(compass(opposite(7)), 'SWD'); assert.equal(opposite(0), 7); assert.equal(opposite(5), 2);
  assert.equal(opposite('x'), 7); assert.deepEqual(neighbours('x'), [1, 2, 4]);
});

test('every corner is itself a cube: nested to a depth there are 8 to the power of the depth', () => {
  assert.equal(nodes(0), 1); assert.equal(nodes(1), 8); assert.equal(nodes(2), 64); assert.equal(nodes(3), 512);
  for (const bad of [-1, 1.5, '2', null, undefined]) assert.equal(nodes(bad), 1);
});

test('rotate turns a point without changing its distance from the centre', () => {
  const p = [1, 1, 1], r = rotate(p, 0.7, -0.4);
  near(Math.hypot(...r), Math.hypot(...p), 'length kept');
  assert.deepEqual(rotate([1, 2, 3], 0, 0), [1, 2, 3]);
  const q = rotate([1, 0, 0], Math.PI / 2, 0); near(q[0], 0); near(q[1], 0); near(q[2], -1);
  const w = rotate([0, 1, 0], 0, Math.PI / 2); near(w[0], 0); near(w[1], 0); near(w[2], 1);
  const z = rotate([0, 0, 1], Math.PI / 2, 0); near(z[0], 1); near(z[1], 0); near(z[2], 0);
  const v = rotate([0, 0, 1], 0, Math.PI / 2); near(v[1], -1, 'pitch moves z into -y'); near(v[2], 0);
  assert.deepEqual(rotate('x', 1, 1), [0, 0, 0]);
  assert.deepEqual(rotate([NaN, 1, Infinity], 0, 0), [0, 1, 0]);
  assert.deepEqual(rotate([1, 2, 3], NaN, 'a'), [1, 2, 3]);
  assert.deepEqual(rotate(null, 1, 1), [0, 0, 0]);
});

test('project puts a point on the screen, nearer points larger', () => {
  assert.deepEqual(project([0, 0, 0], 100, 4), { x: 0, y: -0, s: 1 });
  const a = project([1, 1, 0], 100, 4), n = project([1, 1, 1], 100, 4), f = project([1, 1, -1], 100, 4);
  assert.deepEqual(a, { x: 100, y: -100, s: 1 });
  near(n.s, 4 / 3); near(n.x, 100 * 4 / 3); near(n.y, -100 * 4 / 3);
  near(f.s, 4 / 5); assert.ok(n.s > a.s && a.s > f.s);
  assert.equal(project([1, 1, 0], 100, 1).s, 1, 'the eye is kept at least 2 away, so a point is never on top of it');
  assert.deepEqual(project([1, 1, 0], 100, 2), { x: 100, y: -100, s: 1 });
  assert.deepEqual(project('x', 10, 4), { x: 0, y: -0, s: 1 });
  assert.deepEqual(project([1, 1, 0], NaN, 4), { x: 0, y: -0, s: 1 });
  assert.equal(K.project, project);
});
