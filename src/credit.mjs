// credit.mjs — who must be named, how, and what must never appear. The two credits are the exact words Simon
// ruled; scan(text) rules on a page or a record as plain text and returns every rule it breaks.
//
//   CREDIT                the two credit lines, word for word
//   mentions(text)        which of the two credited bodies of work the text draws on
//   scan(text)            → [{ rule, hit }]: model-name · shorthand · cosmology · credit-thomas · credit-gary
// Pure and total.
export const CREDIT = {
  thomas: 'Powered by the Konomi architecture, created by Thomas Frumkin',
  gary: 'Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC',
};
const str = (x) => (typeof x === 'string' ? x : '');
// the names of models that run on Simon's machine are never public; the pattern is built from parts so this file does not carry them
const MODELS = new RegExp(`\\b(?:${['qw' + 'en', 'lla' + 'ma', 'mis' + 'tral', 'gem' + 'ma', 'deep' + 'seek', 'olla' + 'ma', 'gg' + 'uf', 'mix' + 'tral', 'phi-?[0-9]'].join('|')})`, 'i');
// three private signs and the words of the private cosmology: never inserted into a credited, falsifiable structure
const SHORTHAND = new RegExp(`[${String.fromCharCode(0x3ba, 0x3c6, 0x25ca)}]`);
const COSMOLOGY = new RegExp(`\\b(?:${['toro' + 'id(?:al)?', 'worm' + 'hole', 'golden' + ' ratio', 'fold' + ' signature'].join('|')})\\b`, 'i');

export function mentions(text) {
  const t = str(text);
  return { thomas: /Konomi|Frumkin/i.test(t), gary: /Floyd|\bGEP\b|\bDSI\b/.test(t) };
}

export function scan(text) {
  const t = str(text), m = mentions(t), out = [];
  const hit = (rule, re) => { const x = t.match(re); if (x) out.push({ rule, hit: x[0] }); };
  hit('model-name', MODELS); hit('shorthand', SHORTHAND); hit('cosmology', COSMOLOGY);
  if (m.thomas && !t.includes(CREDIT.thomas)) out.push({ rule: 'credit-thomas', hit: 'Konomi is named without the credit line' });
  if (m.gary && !t.includes(CREDIT.gary)) out.push({ rule: 'credit-gary', hit: 'Gary W. Floyd\'s work is named without his full credit' });
  return out;
}

export default { CREDIT, mentions, scan };
