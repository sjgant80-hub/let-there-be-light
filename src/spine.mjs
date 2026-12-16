// spine.mjs — re-run, don't trust. Every record the page shows has a hash you can work out again; a chain of
// records links each to the one before, so an edit anywhere breaks every link after it. The hash is SHA-256, the
// same bytes in Node and in a browser tab.
//
//   canon(value)           one exact text for any value: keys sorted, numbers and strings as JSON, anything else null
//   digest(value)          the SHA-256 of that text, as 64 hex characters
//   chain(bodies)          the bodies as linked records { i, prev, hash, body }
//   verify(links)          -1 when every link holds, else the index of the first that does not
// Pure and total.
import { sha256, hex } from '../vendor/light/sha256.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const GENESIS = '0'.repeat(64);

export function canon(v, depth = 0) {
  try {
    if (depth > 32) return 'null';
    if (v === null || typeof v === 'boolean') return String(v);
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'null';
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return `[${v.map((x) => canon(x, depth + 1)).join(',')}]`;
    if (typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k], depth + 1)}`).join(',')}}`;
    return 'null';
  } catch { return 'null'; }
}
export const digest = (v) => hex(sha256(new TextEncoder().encode(canon(v))));

export function chain(bodies) {
  let prev = GENESIS;
  return (Array.isArray(bodies) ? bodies : []).map((body, i) => { const link = { i, prev, hash: digest({ i, prev, body }), body }; prev = link.hash; return link; });
}
export function verify(links) {
  let prev = GENESIS;
  const all = Array.isArray(links) ? links : [];
  for (let i = 0; i < all.length; i++) {
    const l = all[i];
    if (get(l, 'i') !== i || get(l, 'prev') !== prev || get(l, 'hash') !== digest({ i, prev, body: get(l, 'body') })) return i;
    prev = l.hash;
  }
  return -1;
}

export default { canon, digest, chain, verify };
