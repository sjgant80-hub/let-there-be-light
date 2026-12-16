// collect-trace.mjs — copy the one traced line of the tongue out of the emergent-language run, byte for byte where it
// is a record, and write data/trace.json. Local tool: it reads a sibling checkout; CI does not run it.
//   node scripts/collect-trace.mjs ../emergent-language
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const dir = process.argv[2] || '../emergent-language';
const run = JSON.parse(readFileSync(`${dir}/data/run.json`, 'utf8'));
const head = spawnSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
const ID = 0;
const row = (r) => { const x = r.rows.find((q) => q.id === ID); return { round: r.round, code: x.code, nested: Array.from(x.code.split('\n')[0]).length === 1, cells: x.cells, codeBytes: x.codeBytes, englishBytes: x.englishBytes, guess: x.guess, correct: x.guessId === x.truthId }; };
const sample = run.sample.id === ID ? run.sample : null;
if (!sample) throw new Error('the recorded sample is not line 0');
const out = {
  v: 'let-there-be-light-trace/1',
  source: { repo: 'sjgant80-hub/emergent-language', commit: head, file: 'data/run.json', page: 'https://sjgant80-hub.github.io/emergent-language/' },
  sealDigest: run.sealDigest,
  english: run.rounds[0].rows[ID].english,
  meaning: { shape: 'ring', color: 'gold', motion: 'still', fill: 'hollow' },
  signs: run.finalLexicon.signs,
  ligatures: Object.fromEntries(Object.entries(run.finalLexicon.ligatures).map(([k, v]) => [k, v.glyph])),
  rounds: [row(run.rounds[0]), row(run.rounds[2])],
  outsider: { accuracy: run.summary.outsiderAccuracy, withoutTable: run.summary.bNoBookAccuracy, shown: 16 },
};
writeFileSync('data/trace.json', JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out, null, 1).slice(0, 1500));
