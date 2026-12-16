// seal-status.mjs — write the hash of the organ records into data/status.json, so an edit to a record afterwards no
// longer matches the hash the seal froze. Run it when the records are final, then seal.
//   node scripts/seal-status.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { digest } from '../src/spine.mjs';
const s = JSON.parse(readFileSync('data/status.json', 'utf8'));
s.seal = { digest: digest(s.organs), over: 'the organs list, canonical JSON, SHA-256' };
writeFileSync('data/status.json', JSON.stringify(s, null, 1) + '\n');
console.log(`status sealed: ${s.seal.digest}`);
