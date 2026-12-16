// organs.mjs — the organism's registry, read as records and ruled on. Nothing here is typed as "green" or "red":
// an organ's status is worked out from its counts (what it built, what its sealed claims did), so an edit to a
// count moves the status and an edit that hides a failure is caught by problems().
//
//   LAYERS, LAYER_NAMES   the four layers of the organism, in the order the page shows them
//   statusOf(organ)       design · built · proved · mixed · red
//   rollup(organs)        the counts the page's receipts are made of
//   find(organs, query)   up to three organs that best answer a question typed in words, each { id, score }
//   problems(organs)      every way a registry contradicts itself, each as { id, rule, why }: [] when it is honest
// Pure and total: garbage in gives design / zero counts / a problem, never a throw.
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const count = (x) => Math.max(0, Number.isInteger(x) ? x : 0);
const list = (x) => (Array.isArray(x) ? x : []);

export const LAYERS = ['body', 'mind-law', 'self', 'spine'];
export const LAYER_NAMES = { body: 'Body', 'mind-law': 'Mind-law', self: 'Self', spine: 'Spine' };
export const STATUSES = ['proved', 'mixed', 'red', 'built', 'design'];
export const CREDIT_KEYS = ['thomas', 'gary'];

export function counts(organ) {
  const c = get(organ, 'claims');
  return { passed: count(get(c, 'passed')), failed: count(get(c, 'failed')), pending: count(get(c, 'pending')) };
}

export function statusOf(organ) {
  if (get(organ, 'built') !== true) return 'design';
  const { passed, failed } = counts(organ);
  if (failed > 0) return passed > 0 ? 'mixed' : 'red';
  return passed > 0 ? 'proved' : 'built';
}

// a gate is clean when every mutant was killed or baselined with a written reason
const cleanGate = (g) => g != null && count(get(g, 'total')) > 0 && count(get(g, 'killed')) + count(get(g, 'baselined')) === get(g, 'total');

export function rollup(organs) {
  const all = list(organs), byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])), byLayer = Object.fromEntries(LAYERS.map((l) => [l, 0]));
  let passed = 0, failed = 0, reds = 0, gates = 0, killed = 0, mutants = 0;
  for (const o of all) {
    byStatus[statusOf(o)]++;
    const layer = get(o, 'layer');
    if (Object.hasOwn(byLayer, layer)) byLayer[layer]++;
    const c = counts(o);
    passed += c.passed; failed += c.failed; reds += list(get(o, 'reds')).length;
    if (cleanGate(get(o, 'gate'))) { gates++; killed += count(get(get(o, 'gate'), 'killed')); mutants += count(get(get(o, 'gate'), 'total')); }
  }
  return { organs: all.length, byStatus, byLayer, claimsPassed: passed, claimsFailed: failed, redsKept: reds, gatesClean: gates, mutantsKilled: killed, mutantsTotal: mutants };
}

export function problems(organs) {
  const out = [], seen = new Set();
  const bad = (o, rule, why) => out.push({ id: String(get(o, 'id')), rule, why });
  for (const o of list(organs)) {
    const id = get(o, 'id'), c = counts(o), built = get(o, 'built') === true, gate = get(o, 'gate');
    if (typeof id !== 'string' || id === '') bad(o, 'id', 'an organ has no id');
    else if (seen.has(id)) bad(o, 'id', 'two organs share this id');
    seen.add(id);
    if (!LAYERS.includes(get(o, 'layer'))) bad(o, 'layer', 'the layer is not one of the four');
    if (typeof get(o, 'name') !== 'string' || typeof get(o, 'line') !== 'string') bad(o, 'words', 'an organ needs a name and a line of plain words');
    if (list(get(o, 'reds')).length !== c.failed) bad(o, 'reds', `${c.failed} claims failed but ${list(get(o, 'reds')).length} reds are kept in words`);
    if (!built && (c.passed + c.failed + c.pending > 0 || gate != null)) bad(o, 'design', 'an organ that is not built carries claims or a gate');
    if (gate != null && !cleanGate(gate)) bad(o, 'gate', 'the gate is not clean: killed plus baselined must equal the total');
    if (c.passed > 0 && list(get(o, 'receipts')).length === 0) bad(o, 'receipt', 'it passed claims but carries no receipt');
    for (const r of list(get(o, 'receipts'))) if (!(typeof get(r, 'src') === 'string' && get(r, 'src') !== '') && get(r, 'private') !== true) bad(o, 'src', 'a receipt has no source and is not marked private');
    for (const k of list(get(o, 'credit'))) if (!CREDIT_KEYS.includes(k)) bad(o, 'credit', `unknown credit key ${String(k)}`);
  }
  return out;
}

const STOP = new Set(['the', 'and', 'why', 'how', 'what', 'are', 'does', 'for', 'with', 'that', 'this', 'from', 'can', 'has', 'not']);
const words = (s) => (String(s ?? '').toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter((w) => !STOP.has(w));
export function find(organs, query) {
  const q = new Set(words(query));
  return list(organs).map((o) => {
    const text = new Set(words([get(o, 'id'), get(o, 'name'), get(o, 'line'), statusOf(o), ...list(get(o, 'reds')).map((r) => get(r, 'text')), ...list(get(o, 'receipts')).map((r) => get(r, 'label'))].join(' ')));
    return { id: get(o, 'id'), score: [...q].filter((w) => text.has(w)).length };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
}

export default { LAYERS, LAYER_NAMES, STATUSES, CREDIT_KEYS, counts, statusOf, rollup, find, problems };
