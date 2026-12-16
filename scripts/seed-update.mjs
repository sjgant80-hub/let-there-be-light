// seed-update.mjs — point the genome seed's good and bad cases at this build's own kind of run (data/run.json).
//   node scripts/seed-update.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const seed = JSON.parse(readFileSync('seed.json', 'utf8')), run = JSON.parse(readFileSync('data/run.json', 'utf8'));
const good = JSON.parse(JSON.stringify(run)), bad = JSON.parse(JSON.stringify(run));
bad.ethics.leaks = 3; // a check that let an organ fire after a block
seed.purpose = 'One AI organism, organ by organ: a Konomi body, a mind-law drawn from Gary W. Floyd\'s papers, Kar as the self and witness as the spine. Each organ shows only the status its own record earned, and the page re-runs its own claims in your browser.'.slice(0, 400);
seed.lane = { id: 'let-there-be-light-claims', accepts: 'a recorded run of this page\'s own sealed claims (data/run.json)', refuses: 'anything that is not such a run' };
seed.interface = { in: JSON.stringify(good), out: 'verified when every claim passes on the run; unverified when any fails; refused when what is given is not a run' };
seed.judge.cases = { good, bad };
seed.boundary.inLane = good;
writeFileSync('seed.json', JSON.stringify(seed, null, 2) + '\n');
console.log('seed.json updated', seed.purpose.length);
