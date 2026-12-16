// gep.mjs — a TOY of the combiner in Gary W. Floyd's Guided Entropy Principle, to show its shape. It is the estate's
// own small illustration, not his work and not a measurement: the constants alpha and beta below are chosen by the
// caller, and the one real test of the idea is a sealed round of the composition fold, not this file.
//
// Credit: Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "The Laws of Entropy-Time:
// Rewriting Thermodynamics with the Guided Entropy Principle," February 2026 (the form of the entropy step, and the
// "coasting" rule: step in only when the gradient steepens), and "NEXUS — Distributed Synthetic Intelligence," 2026
// (intelligence lives in the entropy surface; the models are specialist organs it calls).
//
//   deltaS(t)              D times C times R times (1 + alpha E - beta |gradient|), the entropy step
//   entropy(probs)         Shannon entropy in bits of a list of weights (0 when nothing is undecided)
//   route(outputs)         which specialist speaks: the one most decided (lowest entropy), the first on a tie
//   act(before, now, m)    "intervene" when the gradient steepened by more than the margin, else "coast"
// Pure and total.
const num = (x) => (Number.isFinite(x) ? x : 0);
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };

export function deltaS(t) {
  return num(get(t, 'D')) * num(get(t, 'C')) * num(get(t, 'R')) * (1 + num(get(t, 'alpha')) * num(get(t, 'E')) - num(get(t, 'beta')) * Math.abs(num(get(t, 'gradS'))));
}

export function entropy(probs) {
  const w = (Array.isArray(probs) ? probs : []).map((p) => Math.max(0, num(p))), total = w.reduce((a, b) => a + b, 0);
  return total === 0 ? 0 : w.reduce((h, x) => (x > 0 ? h - (x / total) * Math.log2(x / total) : h), 0);
}

export function route(outputs) {
  const rows = (Array.isArray(outputs) ? outputs : []).map((o) => ({ id: get(o, 'id'), entropy: entropy(get(o, 'probs')) }));
  if (rows.length === 0) return null;
  const best = rows.reduce((a, b) => (b.entropy < a.entropy ? b : a));
  const others = rows.filter((r) => r !== best).map((r) => r.entropy);
  return { id: best.id, entropy: best.entropy, margin: others.length === 0 ? null : Math.min(...others) - best.entropy };
}

export const act = (before, now, margin) => (Math.abs(num(now)) - Math.abs(num(before)) > num(margin) ? 'intervene' : 'coast');

export default { deltaS, entropy, route, act };
