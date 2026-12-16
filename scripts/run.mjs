// run.mjs — make the sealed run: read the status records and the traced line, run every experiment, and write
// data/run.json with the seal's own hash on it. The page runs the very same function in your browser.
//   node scripts/run.mjs            write data/run.json and data/published.json
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runAll } from '../src/experiments.mjs';
import { verdicts } from '../src/claims.mjs';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const seal = createHash('sha256').update(readFileSync('SEAL.json')).digest('hex');
const run = runAll({ status: read('data/status.json'), trace: read('data/trace.json'), seal });
writeFileSync('data/run.json', JSON.stringify(run, null, 1) + '\n');
writeFileSync('data/published.json', JSON.stringify({ v: 'let-there-be-light-published/1', run: true, seal }, null, 1) + '\n');
for (const v of verdicts(run)) console.log(`${v.id} ${v.pass === true ? 'PASS' : v.pass === false ? 'FAIL' : 'pending'}  ${v.name}: ${v.result}`);
