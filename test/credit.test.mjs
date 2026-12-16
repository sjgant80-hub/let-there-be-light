import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { CREDIT, mentions, scan } from '../src/credit.mjs';

const both = `${CREDIT.thomas}. ${CREDIT.gary}.`;

test('the two credit lines are the exact words Simon ruled', () => {
  assert.equal(CREDIT.thomas, 'Powered by the Konomi architecture, created by Thomas Frumkin');
  assert.equal(CREDIT.gary, 'Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC');
  assert.equal(K.scan, scan);
});

test('mentions: which credited bodies of work a text draws on', () => {
  assert.deepEqual(mentions('nothing here'), { thomas: false, gary: false });
  assert.deepEqual(mentions('the Konomi cube'), { thomas: true, gary: false });
  assert.deepEqual(mentions('by thomas frumkin'), { thomas: true, gary: false });
  assert.deepEqual(mentions('Gary W. Floyd wrote'), { thomas: false, gary: true });
  assert.deepEqual(mentions('the GEP combiner'), { thomas: false, gary: true });
  assert.deepEqual(mentions('a DSI store'), { thomas: false, gary: true });
  assert.deepEqual(mentions('a gep and a dsi in lower case'), { thomas: false, gary: false }, 'the initials are matched as written');
  assert.deepEqual(mentions('GEPS and DSIs'), { thomas: false, gary: false }, 'whole words only');
  for (const bad of [null, undefined, 7, {}, []]) assert.deepEqual(mentions(bad), { thomas: false, gary: false });
});

test('scan: clean text, and text that names a credited body of work with its credit, breaks no rule', () => {
  assert.deepEqual(scan('A plain sentence about nothing credited.'), []);
  assert.deepEqual(scan(both + ' The Konomi cube and the GEP combiner.'), []);
  assert.deepEqual(scan(CREDIT.thomas + ' and the Konomi cube'), []);
  assert.deepEqual(scan(''), []);
  for (const bad of [null, undefined, 7, {}, []]) assert.deepEqual(scan(bad), []);
});

test('scan: naming a credited work without the full credit is a break', () => {
  assert.deepEqual(scan('The Konomi cube.'), [{ rule: 'credit-thomas', hit: 'Konomi is named without the credit line' }]);
  assert.deepEqual(scan('Gary Floyd wrote it.'), [{ rule: 'credit-gary', hit: 'Gary W. Floyd\'s work is named without his full credit' }]);
  assert.deepEqual(scan('Gary W. Floyd, ThunderStruck Service LLC. ' + CREDIT.thomas).map((r) => r.rule), ['credit-gary'], 'the name alone, or the company alone, is not the credit');
  assert.deepEqual(scan('the GEP ' + CREDIT.thomas).map((r) => r.rule), ['credit-gary']);
  assert.deepEqual(scan('Konomi ' + CREDIT.gary).map((r) => r.rule), ['credit-thomas']);
});

test('scan: a model name never appears, whatever the case', () => {
  const m = (...p) => p.join('');
  for (const name of [m('qw', 'en'), m('Lla', 'ma'), m('mis', 'tral'), m('GEM', 'MA'), m('deep', 'seek'), m('olla', 'ma'), m('gg', 'uf'), m('mix', 'tral'), 'phi-3', 'phi4']) {
    const r = scan(`it runs on ${name} here`);
    assert.deepEqual(r.map((x) => x.rule), ['model-name'], name);
    assert.equal(r[0].hit.toLowerCase(), name.toLowerCase().replace(/^phi-?[0-9].*$/, (s) => s.slice(0, s.search(/[0-9]/) + 1)));
  }
  assert.deepEqual(scan('a philosophy of the lama and a rephrase 3'), [], 'only the names, at a word start');
});

test('scan: the private signs and the private cosmology never appear', () => {
  for (const ch of [0x3ba, 0x3c6, 0x25ca]) assert.deepEqual(scan(`a ${String.fromCharCode(ch)} sign`).map((x) => x.rule), ['shorthand']);
  assert.equal(scan('a sign').length, 0);
  for (const w of ['toroid', 'toroidal', 'Wormhole', 'golden ratio', 'fold signature']) assert.deepEqual(scan(`the ${w} here`).map((x) => x.rule), ['cosmology'], w);
  assert.deepEqual(scan('a goldenrod ratio and a manifold signature'), []);
  assert.deepEqual(scan('a toroidals'), [], 'whole words only');
  const many = scan(`${String.fromCharCode(0x3ba)} wormhole Konomi`).map((x) => x.rule);
  assert.deepEqual(many, ['shorthand', 'cosmology', 'credit-thomas']);
});
