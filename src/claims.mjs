// claims.mjs — this build's claims, each a verdict worked out from the recorded run and nothing else. A claim with
// no run behind it is PENDING (pass: null): never passed, never failed, by default. The bars are written in
// CLAIMS.md and here BEFORE the run, and the seal (node scripts/seal.mjs) freezes this file.
//
//   CLAIMS                the nine claims, each with its bar in words and the test that rules on a run
//   verdicts(run)         → [{ id, name, bar, pass, result }]
//   receipts(run)         → the page's receipts: [{ n, label }], or [] while nothing is measured
// What these claims are about: whether THIS PAGE is honest and whether its own re-runnable parts do what they say.
// They are not claims that the organs it shows work: each organ's own record says that, in its own words, in red or
// in green. Pure and total.
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const count = (x) => (Number.isInteger(x) ? x : -1);
const ids = (x) => (Array.isArray(x) ? x.join(', ') : '');

export const CLAIMS = [
  { id: 'S1', name: 'The registry is honest', bar: 'no organ contradicts its own counts, and the records are the records that were sealed',
    test: (r) => { const g = get(r, 'registry'), p = count(get(g, 'problems')); return { pass: p === 0 && count(get(g, 'organs')) > 0 && get(r, 'statusDigest') === get(r, 'sealedStatusDigest'), result: `${get(g, 'organs')} organs, ${p} contradictions; records ${get(r, 'statusDigest') === get(r, 'sealedStatusDigest') ? 'match' : 'do NOT match'} the sealed hash` }; } },
  { id: 'S2', name: 'Every failure stays in view', bar: 'each failed claim of every organ is kept in words, and the composition fold is shown red',
    test: (r) => { const g = get(r, 'registry'); return { pass: count(get(g, 'claimsFailed')) > 0 && get(g, 'redsKept') === get(g, 'claimsFailed') && get(g, 'foldStatus') === 'red', result: `${get(g, 'redsKept')} reds kept for ${get(g, 'claimsFailed')} failed claims; the fold is ${get(g, 'foldStatus')}` }; } },
  { id: 'S3', name: 'A design is not claimed as built', bar: 'an organ that is only a design carries no claim and no gate number',
    test: (r) => { const g = get(r, 'registry'); return { pass: get(g, 'designsClean') === true && Array.isArray(get(g, 'designs')) && g.designs.length > 0, result: `${get(get(g, 'designs'), 'length')} designs (${ids(get(g, 'designs'))}), ${get(g, 'designsClean') === true ? 'none carries a claim or a gate' : 'ONE CARRIES A CLAIM OR A GATE'}` }; } },
  { id: 'S4', name: 'The traced line re-derives', bar: 'all eight checks on the recorded line of the tongue pass when worked out again by code',
    test: (r) => { const t = get(r, 'trace'); return { pass: get(t, 'pass') === true && get(t, 'total') === 8, result: `${get(t, 'passed')} of ${get(t, 'total')} checks` }; } },
  { id: 'S5', name: 'Nothing fires before the check says PASS', bar: 'over 2,000 generated cases, no organ fires on BLOCK or PENDING, and no high worst-case part is bought off',
    test: (r) => { const e = get(r, 'ethics'); return { pass: get(e, 'cases') === 2000 && get(e, 'leaks') === 0 && get(e, 'compensated') === 0 && get(e, 'pass') > 0 && get(e, 'block') > 0 && get(e, 'pending') > 0, result: `${get(e, 'cases')} cases: ${get(e, 'pass')} pass, ${get(e, 'block')} block, ${get(e, 'pending')} pending; ${get(e, 'leaks')} fired when they should not` }; } },
  { id: 'S6', name: 'A dream cannot act until it is reviewed', bar: 'over 500 generated nights, every dreamed join is inert, and the review keeps only joins at or above 0.7',
    test: (r) => { const d = get(r, 'dream'); return { pass: get(d, 'cases') === 500 && get(d, 'breaks') === 0 && get(d, 'found') > 0 && get(d, 'kept') > 0, result: `${get(d, 'cases')} nights: ${get(d, 'found')} joins dreamed, ${get(d, 'kept')} kept, ${get(d, 'forgotten')} forgotten, ${get(d, 'flagged')} flagged; ${get(d, 'breaks')} broke the rule` }; } },
  { id: 'S7', name: 'An edit breaks the chain at that record', bar: 'editing any one record is caught at exactly that record, every time',
    test: (r) => { const c = get(r, 'chain'); return { pass: get(c, 'ok') === true && get(c, 'tried') > 0 && get(c, 'caught') === get(c, 'tried'), result: `${get(c, 'caught')} of ${get(c, 'tried')} edits caught at the right record` }; } },
  { id: 'S8', name: 'A hidden failure is caught', bar: 'hiding a failure, erasing it, claiming a design is proved, or dropping a receipt is refused every time',
    test: (r) => { const t = get(r, 'tamper'); return { pass: get(t, 'tried') > 0 && get(t, 'caught') === get(t, 'tried'), result: `${get(t, 'caught')} of ${get(t, 'tried')} tamperings refused: ${get(t, 'byRules')} by the rules, ${get(t, 'byHash')} by the sealed hash` }; } },
  { id: 'S9', name: 'The credit holds', bar: 'both credit lines are present in full, and no model name, private sign or private word is on the page records',
    test: (r) => { const c = get(r, 'credit'); return { pass: get(c, 'thomas') === true && get(c, 'gary') === true && Array.isArray(get(c, 'violations')) && c.violations.length === 0, result: `${get(c, 'thomas') === true ? 'Thomas Frumkin credited' : 'THOMAS NOT CREDITED'}, ${get(c, 'gary') === true ? 'Gary W. Floyd credited in full' : 'GARY NOT CREDITED IN FULL'}, ${get(get(c, 'violations'), 'length')} rule breaks` }; } },
];

const whole = (run) => get(run, 'v') === 'let-there-be-light-run/1' && get(run, 'registry') != null && get(run, 'ethics') != null;

export function verdicts(run) {
  return CLAIMS.map((c) => {
    const r = whole(run) ? c.test(run) : { pass: null, result: 'the run has not been made' };
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export function receipts(run) {
  if (!whole(run)) return [];
  const g = get(run, 'registry'), v = verdicts(run);
  return [
    { n: String(get(g, 'redsKept')), label: 'failures kept, each in red' },
    { n: String(get(g, 'organs')), label: 'organs, each at its earned status' },
    { n: `${v.filter((x) => x.pass === true).length}/${v.length}`, label: 'page claims pass; re-run them below' },
  ];
}

export default { CLAIMS, verdicts, receipts };
