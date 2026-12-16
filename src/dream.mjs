// dream.mjs — a TOY of the two-phase night in Gary W. Floyd's dream-state paper, to show its shape. The constants
// 0.7, 0.3 and 0.5 are the ones the paper gives; the similarity (shared tags) and the whole file are the estate's own
// illustration, not his implementation. The paper's hard rule is the part worth keeping: what a dream finds is
// INERT, it cannot act, until a waking review has kept it.
//
// Credit: Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "Dream State Architecture:
// GEP-Guided Memory Consolidation and Entropy Regulation in Artificial Consciousness Systems," 2025.
//
//   T                      the thresholds: wake 0.7, dream 0.3, forget 0.5
//   similarity(a, b)       shared tags over all tags (0 to 1)
//   dream(memories)        every pair at or above the dream threshold, each marked inert
//   wake(candidates)       the waking review: keep at or above 0.7, forget below 0.5, flag in between
//   canAct(candidate)      true only for a candidate a review has kept
// Pure and total.
export const T = { wake: 0.7, dream: 0.3, forget: 0.5 };
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const tags = (m) => new Set((Array.isArray(get(m, 'tags')) ? m.tags : []).filter((t) => typeof t === 'string'));

export function similarity(a, b) {
  const x = tags(a), y = tags(b), shared = [...x].filter((t) => y.has(t)).length, all = new Set([...x, ...y]).size;
  return all === 0 ? 0 : shared / all;
}

export function dream(memories) {
  const ms = Array.isArray(memories) ? memories : [], out = [];
  ms.forEach((x, i) => ms.slice(i + 1).forEach((y) => {
    const score = similarity(x, y);
    if (score >= T.dream) out.push({ a: get(x, 'id'), b: get(y, 'id'), score, inert: true });
  }));
  return out.sort((p, q) => q.score - p.score);
}

export function wake(candidates) {
  const kept = [], forgotten = [], flagged = [];
  for (const c of Array.isArray(candidates) ? candidates : []) {
    const s = get(c, 'score');
    if (s >= T.wake) kept.push({ a: c.a, b: c.b, score: s, inert: false });
    else if (s < T.forget) forgotten.push({ a: get(c, 'a'), b: get(c, 'b'), score: s, inert: true });
    else flagged.push({ a: get(c, 'a'), b: get(c, 'b'), score: s, inert: true });
  }
  return { kept, forgotten, flagged };
}

export const canAct = (c) => get(c, 'inert') === false;

export default { T, similarity, dream, wake, canAct };
