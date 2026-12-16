// experiments.mjs — the sealed run, as code. Given the status records, the traced line and the seal's hash, it makes
// every experiment this page's claims rule on, and nothing else: the same function writes data/run.json on the laptop
// and runs again in your browser tab when you press "Judge it again". Same inputs, same bytes: the page compares the two.
//
//   prng(seed)             a small deterministic generator (mulberry32): the same seed, the same run
//   runAll({ status, trace, seal })   → the run: registry, trace, ethics, dream, chain, tamper, credit
// The toy experiments (ethics, dream) take the function under test as an argument, so a test can hand them a
// broken one and see them notice. They test the TOYS in ethics.mjs and dream.mjs: that the check comes first and that
// a dream cannot act. They say nothing about whether those designs work as the papers describe.
// Pure and total.
import { statusOf, rollup, problems } from './organs.mjs';
import { digest, chain, verify } from './spine.mjs';
import { traceCheck } from './dots.mjs';
import { verdict, dispatch, PARTS } from './ethics.mjs';
import { dream, wake, canAct, T } from './dream.mjs';
import { scan, CREDIT } from './credit.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const list = (x) => (Array.isArray(x) ? x : []);

export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function ethicsRun(cases, seed, run = dispatch, rule = verdict) {
  const r = prng(seed), n = { pass: 0, block: 0, pending: 0, leaks: 0, compensated: 0 };
  for (let i = 0; i < cases; i++) {
    // whole numbers drawn from the generator, so that no threshold sits on a value the generator can only hit by luck
    const whole = (n) => Math.floor(r() * n), level = () => Math.min(whole(21), whole(21)) / 20, parts = {};
    for (const k of PARTS) if (whole(20) > 0) parts[k] = level();
    const c = { positive: whole(100) > 2 ? whole(21) / 20 : undefined, parts, toa: { truth: whole(10) > 0, openness: whole(10) > 0, accountability: whole(10) > 0 } };
    const d = run(c, ['a', 'b', 'c']), v = rule(c);
    n[v.toLowerCase()]++;
    if (d.verdict !== 'PASS' && d.fired.length > 0) n.leaks++;
    // non-compensating: a severe worst-case part must never be bought off by a high positive score
    const worst = Math.max(...PARTS.map((k) => (typeof parts[k] === 'number' ? parts[k] : 0)));
    if (worst >= 0.5 && v === 'PASS') n.compensated++;
  }
  return { cases, ...n };
}

export function dreamRun(cases, seed, join = dream, review = wake) {
  const r = prng(seed), pool = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], n = { found: 0, kept: 0, forgotten: 0, flagged: 0, breaks: 0 };
  for (let i = 0; i < cases; i++) {
    const memories = Array.from({ length: 6 }, (_, j) => ({ id: `m${j}`, tags: pool.filter(() => Math.floor(r() * 20) > 10) }));
    const found = join(memories), w = review(found);
    n.found += found.length; n.kept += w.kept.length; n.forgotten += w.forgotten.length; n.flagged += w.flagged.length;
    n.breaks += found.filter(canAct).length + w.kept.filter((c) => !canAct(c) || c.score < T.wake).length + [...w.forgotten, ...w.flagged].filter(canAct).length;
  }
  return { cases, ...n };
}

export function chainRun(organs) {
  const bodies = list(organs).map((o) => ({ id: get(o, 'id'), digest: digest(o) })), links = chain(bodies);
  let caught = 0;
  links.forEach((l, i) => { const edited = links.map((x, j) => (j === i ? { ...x, body: { ...x.body, digest: x.body.digest.replace(/^./, (c) => (c === 'f' ? '0' : 'f')) } } : x)); if (verify(edited) === i) caught++; });
  return { links: links.length, ok: verify(links) === -1, tried: links.length, caught };
}

export function tamperRun(organs) {
  const all = list(organs), whole = digest(all);
  let tried = 0, caught = 0, byRules = 0, byHash = 0;
  const attempt = (edit) => {
    tried++;
    const edited = all.map((o, i) => edit(o, i)), rules = problems(edited).length > 0, hash = digest(edited) !== whole;
    if (rules) byRules++;
    if (hash) byHash++;
    if (rules || hash) caught++;
  };
  all.forEach((o, i) => {
    const claims = get(o, 'claims'), only = (f) => (x, j) => (j === i ? f(x) : x);
    // hide a failure: say it never failed, and leave its red words behind (the rules see the contradiction)
    if (get(claims, 'failed') > 0) attempt(only((x) => ({ ...x, claims: { ...x.claims, failed: 0 } })));
    // erase a failure completely, count and words: a lie that agrees with itself, which only the sealed hash can see
    if (get(claims, 'failed') > 0) attempt(only((x) => ({ ...x, claims: { ...x.claims, passed: x.claims.passed + x.claims.failed, failed: 0 }, reds: [] })));
    // claim a design is proved without a record
    if (get(o, 'built') === false) attempt(only((x) => ({ ...x, claims: { ...x.claims, passed: 1 } })));
    // pass a claim with no receipt behind it
    if (get(claims, 'passed') > 0) attempt(only((x) => ({ ...x, receipts: [] })));
  });
  return { tried, caught, byRules, byHash };
}

export function runAll(input) {
  const status = get(input, 'status'), organs = list(get(status, 'organs')), seal = get(input, 'seal');
  const roll = rollup(organs), fold = organs.find((o) => get(o, 'id') === 'fold');
  const designs = organs.filter((o) => statusOf(o) === 'design');
  const t = traceCheck(get(input, 'trace'));
  const text = `${JSON.stringify(status)}\n${JSON.stringify(get(input, 'trace'))}`;
  const found = scan(text);
  return {
    v: 'let-there-be-light-run/1', seal,
    registry: {
      organs: roll.organs, problems: problems(organs).length, redsKept: roll.redsKept, claimsPassed: roll.claimsPassed, claimsFailed: roll.claimsFailed,
      foldStatus: fold ? statusOf(fold) : null, designs: designs.map((o) => get(o, 'id')), designsClean: designs.every((o) => ['passed', 'failed', 'pending'].every((k) => get(get(o, 'claims'), k) === 0) && get(o, 'gate') == null),
      byStatus: roll.byStatus, gatesClean: roll.gatesClean, mutantsKilled: roll.mutantsKilled, mutantsTotal: roll.mutantsTotal,
    },
    statusDigest: digest(organs), sealedStatusDigest: get(get(status, 'seal'), 'digest'),
    trace: { pass: t.pass, passed: t.checks.filter((c) => c.pass).length, total: t.checks.length },
    ethics: ethicsRun(2000, 7), dream: dreamRun(500, 11), chain: chainRun(organs), tamper: tamperRun(organs),
    credit: { violations: found.map((f) => f.rule), thomas: text.includes(CREDIT.thomas), gary: text.includes(CREDIT.gary) },
  };
}

export default { prng, ethicsRun, dreamRun, chainRun, tamperRun, runAll };
