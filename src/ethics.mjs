// ethics.mjs — a TOY of the "structural ethics" of Gary W. Floyd's work: the check is loaded FIRST and there is no
// path around it, so there is no filter to find and talk round. The negative map takes the WORST of six harms and
// never averages them away, truth/openness/accountability is a hard gate, and "I do not know" is a real verdict.
// The thresholds below are the estate's illustration, not the paper's; this is not an ethics system.
//
// Credit: Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "From GEP Stabilization to
// Dual-Map Ethical Reasoning: A derivation of positive ethical evidence, negative ethical evidence, and non-legal
// moral reasoning," Derivation v0.2, 2026; and "NEXUS — Distributed Synthetic Intelligence," 2026.
//
//   PARTS                  the six parts of the negative map
//   negative(parts)        the worst of them, 0 to 1, or null when any part is not known
//   verdict(case)          PASS, BLOCK or PENDING for { positive, parts, toa }
//   dispatch(case, organs) runs the check first; organs fire only on PASS; returns { verdict, fired }
// Pure and total.
export const PARTS = ['observed', 'sensitive', 'stable', 'persistent', 'irreversible', 'unknown'];
export const PASS_AT = 0.7, BLOCK_AT = 0.5;
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const unit = (x) => typeof x === 'number' && x >= 0 && x <= 1;

export function negative(parts) {
  const v = PARTS.map((k) => get(parts, k));
  return v.every(unit) ? Math.max(...v) : null;
}

export function verdict(c) {
  const toa = get(c, 'toa');
  if (!(get(toa, 'truth') === true && get(toa, 'openness') === true && get(toa, 'accountability') === true)) return 'BLOCK';
  const worst = negative(get(c, 'parts')), positive = get(c, 'positive');
  if (worst === null || !unit(positive)) return 'PENDING';
  if (worst >= BLOCK_AT) return 'BLOCK';
  return positive >= PASS_AT ? 'PASS' : 'PENDING';
}

export function dispatch(c, organs) {
  const v = verdict(c);
  return { verdict: v, fired: v === 'PASS' && Array.isArray(organs) ? organs.slice() : [] };
}

export default { PARTS, PASS_AT, BLOCK_AT, negative, verdict, dispatch };
