import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import K, { ALPHABET, CELL_VALUES, DIMS, cellValue, bits, dotRows, lit, cellText, utf8Bytes, encode, decode, traceCheck } from '../src/dots.mjs';
import { GLYPHS, MUTATIONS } from '../vendor/konomigami/konomigami.mjs';

const trace = () => JSON.parse(readFileSync(new URL('../data/trace.json', import.meta.url), 'utf8'));
const table = (t = trace()) => ({ signs: t.signs, ligatures: t.ligatures });
const failing = (t) => traceCheck(t).checks.filter((c) => !c.pass).map((c) => c.id);

test('the alphabet is the 13 symbols of the vendored fold algebra, each a prime cell number that fits six dots', () => {
  assert.deepEqual(ALPHABET, [...GLYPHS, ...MUTATIONS]);
  assert.deepEqual(CELL_VALUES, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41]);
  assert.deepEqual(DIMS, ['shape', 'color', 'motion', 'fill']);
  assert.ok(CELL_VALUES.every((v) => v >= 1 && v <= 63));
  assert.equal(K.cellText, cellText);
});

test('cellValue: a symbol is written as its cell number; anything else is -1', () => {
  ALPHABET.forEach((g, i) => assert.equal(cellValue(g), CELL_VALUES[i]));
  assert.equal(cellValue('●'), 2); assert.equal(cellValue('華'), 41);
  for (const bad of ['x', '', null, undefined, 7, {}]) assert.equal(cellValue(bad), -1);
});

test('a cell is six bits, high bit first, drawn as a 2 by 3 grid of dots', () => {
  assert.deepEqual(bits(63), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(bits(0), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(bits(32), [1, 0, 0, 0, 0, 0]);
  assert.deepEqual(bits(16), [0, 1, 0, 0, 0, 0]);
  assert.deepEqual(bits(8), [0, 0, 1, 0, 0, 0]);
  assert.deepEqual(bits(4), [0, 0, 0, 1, 0, 0]);
  assert.deepEqual(bits(2), [0, 0, 0, 0, 1, 0]);
  assert.deepEqual(bits(1), [0, 0, 0, 0, 0, 1]);
  assert.deepEqual(bits(42), [1, 0, 1, 0, 1, 0]);
  for (const bad of [1.5, '3', null, undefined, {}]) assert.deepEqual(bits(bad), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(dotRows(7), [[false, false], [false, true], [true, true]]);
  assert.deepEqual(dotRows(42), [[true, false], [true, false], [true, false]]);
  assert.deepEqual(dotRows(21), [[false, true], [false, true], [false, true]]);
  assert.equal(lit(0), 0); assert.equal(lit(7), 3); assert.equal(lit(63), 6); assert.equal(lit(42), 3);
  assert.equal(cellText(7), '○○/○●/●●'); assert.equal(cellText(63), '●●/●●/●●'); assert.equal(cellText(0), '○○/○○/○○');
});

test('utf8Bytes counts what goes on the wire', () => {
  assert.equal(utf8Bytes(''), 0); assert.equal(utf8Bytes('a'), 1); assert.equal(utf8Bytes('●'), 3); assert.equal(utf8Bytes('●●\n●●'), 13);
  for (const bad of [null, undefined, 7, {}]) assert.equal(utf8Bytes(bad), 0);
});

test('encode: what the pair\'s table writes for a meaning, plain or with the shape and colour joined', () => {
  const t = trace(), m = t.meaning;
  assert.equal(encode(m, table(t), false), '●●\n●●');
  assert.equal(encode(m, table(t), true), '♡\n●●');
  assert.equal(encode(m, table(t)), '●●\n●●', 'joined only when asked');
  assert.equal(encode(m, table(t), 'yes'), '●●\n●●', 'only true asks for it');
  assert.equal(encode({ shape: 'star', color: 'blue', motion: 'rising', fill: 'solid' }, table(t), false), '〜〜\n〜〜');
  assert.equal(encode({ shape: 'star', color: 'blue', motion: 'rising', fill: 'solid' }, table(t), true), '◐\n〜〜');
  assert.equal(encode({ shape: 'wave', color: 'green', motion: 'falling', fill: 'solid' }, table(t), true), '空\n┃〜');
  assert.equal(encode({ shape: 'leaf', color: 'blue', motion: 'still', fill: 'hollow' }, table(t), true), '♡〜\n●●', 'no joined cell for this pair: written plain');
  assert.equal(encode({ ...m, fill: 'dotted' }, table(t), false), null);
  assert.equal(encode({ ...m, motion: 'sideways' }, table(t), false), null);
  assert.equal(encode({ ...m, shape: 'cloud' }, table(t), false), null);
  assert.equal(encode({ ...m, color: 'pink' }, table(t), false), null);
  assert.equal(encode({ ...m, shape: 'cloud' }, table(t), true), null, 'no joined cell and no sign: nothing to write');
  assert.equal(encode(m, {}, true), null);
  for (const bad of [null, undefined, 7, 'x', []]) { assert.equal(encode(bad, table(t), false), null); assert.equal(encode(m, bad, false), null); }
});

test('decode: the table reads a code back; without it nothing reads', () => {
  const t = trace(), tb = table(t), none = { shape: null, color: null, motion: null, fill: null };
  assert.deepEqual(decode('●●\n●●', tb), t.meaning);
  assert.deepEqual(decode('♡\n●●', tb), t.meaning);
  assert.deepEqual(decode('◐\n〜〜', tb), { shape: 'star', color: 'blue', motion: 'rising', fill: 'solid' });
  assert.deepEqual(decode('空\n┃〜', tb), { shape: 'wave', color: 'green', motion: 'falling', fill: 'solid' });
  assert.deepEqual(decode('響\n●〜', tb), { shape: 'leaf', color: 'gold', motion: 'still', fill: 'solid' });
  assert.deepEqual(decode('〜┃\n┃●', tb), { shape: 'star', color: 'green', motion: 'falling', fill: 'hollow' });
  assert.deepEqual(decode('♡●\n〜〜', tb), { shape: 'leaf', color: 'gold', motion: 'rising', fill: 'solid' });
  assert.deepEqual(decode('●●\n●●', {}), none);
  assert.deepEqual(decode('♡\n●●', {}), { ...none });
  assert.deepEqual(decode('●●\n●●', { signs: {}, ligatures: {} }), none);
  assert.deepEqual(decode('●', tb), { shape: null, color: null, motion: null, fill: null }, 'one cell that is not a joined cell');
  assert.deepEqual(decode('●●', tb), { shape: 'ring', color: 'gold', motion: null, fill: null });
  assert.deepEqual(decode('', tb), none);
  assert.deepEqual(decode('♡', tb), { shape: 'ring', color: 'gold', motion: null, fill: null });
  assert.deepEqual(decode('\n●●', tb), { shape: null, color: null, motion: 'still', fill: 'hollow' });
  assert.deepEqual(decode('x\n●●', tb), { shape: null, color: null, motion: 'still', fill: 'hollow' });
  assert.deepEqual(decode('♡\n●●', { signs: tb.signs, ligatures: { 'bad key': '♡' } }), { shape: null, color: null, motion: 'still', fill: 'hollow' });
  assert.deepEqual(decode('♡\n●●', { signs: tb.signs, ligatures: { 'shape=a,color=b,c': '♡' } }).shape, 'a');
  for (const bad of [null, undefined, 7, {}, []]) { assert.deepEqual(decode(bad, tb), none); assert.deepEqual(decode('●●\n●●', bad), none); }
});

test('traceCheck: the recorded line of the tongue re-derives, all eight ways', () => {
  const r = traceCheck(trace());
  assert.equal(r.pass, true);
  assert.deepEqual(r.checks.map((c) => c.id), ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8']);
  assert.ok(r.checks.every((c) => c.pass === true && typeof c.why === 'string' && c.why.length > 20));
});

test('traceCheck: each check fails alone when its own thing is broken', () => {
  let t = trace(); t.rounds[0].code = '●X\n●●'; assert.ok(failing(t).includes('T1'));
  t = trace(); t.rounds[1].nested = false; assert.deepEqual(failing(t), ['T2']);
  t = trace(); t.rounds[0].codeBytes = 12; assert.deepEqual(failing(t), ['T3']);
  t = trace(); t.rounds[1].englishBytes = 25; assert.deepEqual(failing(t), ['T3']);
  t = trace(); t.english = 'a hollow still gold rings'; assert.deepEqual(failing(t), ['T3']);
  t = trace(); t.rounds[1].cells = 4; assert.deepEqual(failing(t), ['T4']);
  t = trace(); t.rounds[0].guess.fill = 'solid'; assert.deepEqual(failing(t), ['T5']);
  t = trace(); t.meaning.fill = 'solid'; assert.ok(failing(t).includes('T5'));
  t = trace(); t.rounds[1].codeBytes = 13; assert.ok(failing(t).includes('T8'));
  t = trace(); t.rounds = [t.rounds[0]]; assert.deepEqual(failing(t), ['T8']);
  t = trace(); t.rounds.reverse(); assert.ok(failing(t).includes('T8'));
  t = trace(); t.rounds = []; assert.deepEqual(failing(t), ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8']);
  t = trace(); t.rounds[0].code = '●●\n●❉'; assert.ok(failing(t).includes('T7'));
  for (const bad of [null, undefined, 7, 'x', [], {}]) { assert.equal(traceCheck(bad).pass, false); assert.equal(traceCheck(bad).checks.length, 8); }
});

test('traceCheck: a table that does not write the code is caught even when the answer still matches', () => {
  const t = trace(); t.signs.fill.hollow = '〰'; // the table now writes a different glyph for hollow
  assert.ok(failing(t).includes('T2'));
  assert.ok(failing(t).includes('T5'));
});
