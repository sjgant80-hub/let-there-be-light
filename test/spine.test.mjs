import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import K, { canon, digest, chain, verify } from '../src/spine.mjs';

const ref = (s) => createHash('sha256').update(s).digest('hex');

test('canon: one exact text for any value, whatever order the keys came in', () => {
  assert.equal(canon({ b: 1, a: [true, null, 'x'] }), '{"a":[true,null,"x"],"b":1}');
  assert.equal(canon({ a: 1, b: 2 }), canon({ b: 2, a: 1 }));
  assert.equal(canon([1, 2.5, -3, 'q"uote', false]), '[1,2.5,-3,"q\\"uote",false]');
  assert.equal(canon({}), '{}'); assert.equal(canon([]), '[]'); assert.equal(canon(null), 'null');
  assert.equal(canon(true), 'true'); assert.equal(canon('a'), '"a"'); assert.equal(canon(0), '0');
  assert.equal(canon({ x: { y: [{ z: 1 }] } }), '{"x":{"y":[{"z":1}]}}');
  assert.equal(canon(undefined), 'null'); assert.equal(canon(NaN), 'null'); assert.equal(canon(Infinity), 'null');
  assert.equal(canon(() => 1), 'null'); assert.equal(canon(10n), 'null'); assert.equal(canon(Symbol('s')), 'null');
  assert.equal(canon([undefined, () => 1]), '[null,null]');
});

test('canon: a circular or toxic value ends in null, never an error', () => {
  const loop = { a: 1 }; loop.me = loop;
  assert.doesNotThrow(() => canon(loop));
  assert.ok(canon(loop).startsWith('{"a":1,"me":{"a":1,"me":'));
  assert.ok(canon(loop).endsWith('null' + '}'.repeat(33)));
  const toxic = { get x() { throw new Error('no'); } };
  assert.equal(canon(toxic), 'null');
  let deep = 1; for (let i = 0; i < 40; i++) deep = [deep];
  assert.ok(canon(deep).includes('null'));
  assert.equal(canon(deep).split('[').length - 1, 33);
});

test('digest is SHA-256 of that text: the same 64 characters Node gives', () => {
  assert.equal(digest({ a: 1 }), ref('{"a":1}'));
  assert.equal(digest('abc'), ref('"abc"'));
  assert.equal(digest(null), ref('null'));
  assert.equal(digest([1, 2, 3]), ref('[1,2,3]'));
  assert.equal(digest({ text: 'x'.repeat(100) }), ref('{"text":"' + 'x'.repeat(100) + '"}'));
  assert.equal(digest({ t: '●●' }), ref('{"t":"●●"}'));
  assert.match(digest({}), /^[0-9a-f]{64}$/);
  assert.notEqual(digest({ a: 1 }), digest({ a: 2 }));
});

test('chain links each record to the one before; verify finds the first that was edited', () => {
  const bodies = [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }];
  const links = chain(bodies);
  assert.equal(links.length, 4);
  assert.equal(links[0].prev, '0'.repeat(64)); assert.equal(links[0].i, 0);
  links.forEach((l, i) => { assert.equal(l.i, i); assert.deepEqual(l.body, bodies[i]); assert.equal(l.hash, ref(`{"body":${JSON.stringify(bodies[i])},"i":${i},"prev":"${l.prev}"}`)); if (i > 0) assert.equal(l.prev, links[i - 1].hash); });
  assert.equal(verify(links), -1);
  assert.equal(verify([]), -1);
  assert.equal(verify(chain([])), -1);
  for (let k = 0; k < 4; k++) {
    const edited = links.map((l, i) => (i === k ? { ...l, body: { n: 99 } } : l));
    assert.equal(verify(edited), k, `body edited at ${k}`);
    const badHash = links.map((l, i) => (i === k ? { ...l, hash: ref('x') } : l));
    assert.equal(verify(badHash), k, `hash edited at ${k}`);
    const badPrev = links.map((l, i) => (i === k ? { ...l, prev: ref('y') } : l));
    assert.equal(verify(badPrev), k, `prev edited at ${k}`);
    const badIndex = links.map((l, i) => (i === k ? { ...l, i: k + 1 } : l));
    assert.equal(verify(badIndex), k, `index edited at ${k}`);
  }
  assert.equal(verify([links[1], links[0]]), 0, 'a reordered chain is refused at once');
  assert.equal(verify(links.slice(1)), 0, 'a chain cut at the start is refused');
  assert.equal(verify(links.slice(0, 2)), -1, 'a chain cut short still holds as far as it goes');
});

test('nothing throws on hostile input', () => {
  for (const bad of [null, undefined, 7, 'x', {}, [null], [7], [[]], [{ i: 0 }]]) { assert.doesNotThrow(() => chain(bad)); assert.doesNotThrow(() => verify(bad)); }
  assert.deepEqual(chain(null), []); assert.deepEqual(chain('x'), []);
  assert.equal(verify(null), -1); assert.equal(verify({}), -1);
  assert.equal(verify([null]), 0); assert.equal(verify([7]), 0);
  assert.equal(chain([undefined])[0].body, undefined);
  assert.equal(K.digest, digest);
});
