// dots.mjs — Thomas Frumkin's dot cell (the Konomi dot protocol), and the one traced line of the tongue read back by
// code alone, with no model. A cell is a 2 by 3 grid of dots over six rings; its six bits are a number from 0 to 63.
// The tongue writes a meaning as two rows of cells: row one the shape and the colour (or one joined cell for both),
// row two the motion and the fill. A reader holding the pair's table reads it back; a reader without it cannot.
//
//   ALPHABET, CELL_VALUES   the 13 symbols of the pair's alphabet and the cell number each is written as
//   cellValue(glyph)        a symbol's cell number, or -1 when it is not in the alphabet
//   bits(v), dotRows(v)     the six ring bits of a cell (high bit first), and its 2 by 3 grid of filled/empty
//   lit(v), cellText(v)     how many rings are lit, and the grid as text
//   utf8Bytes(s)            how many bytes the text takes on the wire
//   encode(meaning, table, nested)   what the table writes for a meaning (null when the table cannot)
//   decode(code, table)     what the table reads from a code: a value for each of four things, or null for each it cannot
//   traceCheck(trace)       every re-derivation of the recorded line: { pass, checks: [{ id, pass, why }] }
// Pure and total.
export const ALPHABET = ['●', '〜', '┃', '♡', '△', '◐', '◯', '火', '水', '空', '雷', '響', '華'];
export const CELL_VALUES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41];
export const DIMS = ['shape', 'color', 'motion', 'fill'];
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const list = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x !== null && typeof x === 'object' ? x : {});

export function cellValue(glyph) {
  const i = ALPHABET.indexOf(glyph);
  return i < 0 ? -1 : CELL_VALUES[i];
}
export function bits(v) {
  const n = Number.isInteger(v) ? v : 0;
  return [0, 1, 2, 3, 4, 5].map((r) => (n >> (5 - r)) & 1);
}
export function dotRows(v) {
  const b = bits(v);
  return [[b[0] === 1, b[1] === 1], [b[2] === 1, b[3] === 1], [b[4] === 1, b[5] === 1]];
}
export const lit = (v) => bits(v).reduce((a, b) => a + b, 0);
export const cellText = (v) => dotRows(v).map((row) => row.map((on) => (on ? '●' : '○')).join('')).join('/');
export const utf8Bytes = (s) => new TextEncoder().encode(typeof s === 'string' ? s : '').length;

const lig = (table, m) => get(obj(get(table, 'ligatures')), `shape=${get(m, 'shape')},color=${get(m, 'color')}`);
const sign = (table, dim, value) => get(obj(get(obj(get(table, 'signs')), dim)), value);
export function encode(meaning, table, nested) {
  const parts = DIMS.map((d) => sign(table, d, get(meaning, d)));
  const joined = nested === true ? lig(table, meaning) : undefined;
  if (parts[2] === undefined || parts[3] === undefined) return null;
  if (joined !== undefined) return `${joined}\n${parts[2]}${parts[3]}`;
  return parts[0] === undefined || parts[1] === undefined ? null : `${parts[0]}${parts[1]}\n${parts[2]}${parts[3]}`;
}

const back = (table, dim, glyph) => { const row = obj(get(obj(get(table, 'signs')), dim)); return Object.keys(row).find((k) => row[k] === glyph) ?? null; };
export function decode(code, table) {
  const rows = (typeof code === 'string' ? code : '').split('\n').map((r) => Array.from(r));
  const out = { shape: null, color: null, motion: null, fill: null };
  const [top = [], bottom = []] = rows;
  if (top.length === 1) {
    const hit = Object.entries(obj(get(table, 'ligatures'))).find(([, g]) => g === top[0]);
    if (hit) { const m = hit[0].match(/^shape=(.*),color=(.*)$/); if (m) { out.shape = m[1]; out.color = m[2]; } }
  } else { out.shape = back(table, 'shape', top[0]); out.color = back(table, 'color', top[1]); }
  out.motion = back(table, 'motion', bottom[0]);
  out.fill = back(table, 'fill', bottom[1]);
  return out;
}

export function traceCheck(trace) {
  const rounds = list(get(trace, 'rounds')), meaning = get(trace, 'meaning'), english = get(trace, 'english');
  const table = { signs: get(trace, 'signs'), ligatures: get(trace, 'ligatures') };
  const glyphs = (c) => Array.from(typeof c === 'string' ? c : '').filter((ch) => ch !== '\n');
  const checks = [];
  const add = (id, pass, why) => checks.push({ id, pass: pass === true, why });
  const all = (f) => rounds.length > 0 && rounds.every(f);
  add('T1', all((r) => glyphs(get(r, 'code')).every((g) => ALPHABET.includes(g))), 'every symbol of every code is one of the 13 in the alphabet');
  add('T2', all((r) => encode(meaning, table, get(r, 'nested') === true) === get(r, 'code')), 'the pair\'s table writes the meaning as exactly the recorded code, plain in the first round and joined in the last');
  add('T3', all((r) => utf8Bytes(get(r, 'code')) === get(r, 'codeBytes') && utf8Bytes(english) === get(r, 'englishBytes')), 'the byte counts recompute from the text itself');
  add('T4', all((r) => glyphs(get(r, 'code')).length === get(r, 'cells')), 'the cell counts recompute from the code');
  add('T5', all((r) => { const d = decode(get(r, 'code'), table); return DIMS.every((k) => d[k] === get(meaning, k) && d[k] === get(get(r, 'guess'), k)); }), 'reading the code back with the table gives the meaning, and the second model\'s recorded answer is the same');
  add('T6', all((r) => DIMS.every((k) => decode(get(r, 'code'), {})[k] === null)), 'without the table not one of the four things can be read');
  add('T7', all((r) => glyphs(get(r, 'code')).every((g) => cellValue(g) !== -1)), 'every cell is one of the alphabet\'s cell numbers, each a number from 1 to 63 of six dots');
  const bytes = rounds.map((r) => get(r, 'codeBytes'));
  add('T8', bytes.at(-1) < bytes[0], 'the joined form takes fewer bytes than the plain form');
  return { pass: checks.every((c) => c.pass), checks };
}

export default { ALPHABET, CELL_VALUES, DIMS, cellValue, bits, dotRows, lit, cellText, utf8Bytes, encode, decode, traceCheck };
