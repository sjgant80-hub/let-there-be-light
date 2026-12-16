// cube.mjs — the cube of Thomas Frumkin's Konomi architecture, as geometry: eight corner nodes named by compass
// (north or south, east or west, up or down), twelve edges where two corners differ by one step, a coordinator at the
// centre, and the law that every corner is itself a cube. The page draws exactly what this works out.
//
//   vertex(i)              the corner's place: [x, y, z] each -1 or 1 (bit 0 east, bit 1 north, bit 2 up)
//   compass(i)             its name: SWD, SED, NWD, NED, SWU, SEU, NWU, NEU
//   EDGES                  the twelve [i, j] pairs one step apart
//   opposite(i)            the far corner through the centre (the diagonal link)
//   neighbours(i)          the three corners one edge away
//   nodes(depth)           how many corner nodes a cube nested to this depth holds: 8 to the power depth
//   rotate(p, yaw, pitch)  a point turned about the vertical, then the sideways axis
//   project(p, size, dist) a point as a screen position { x, y, s } with perspective scale s
// Pure and total.
// a corner number wraps round the eight corners; anything that is not a whole number is corner 0
const int3 = (i) => (Number.isInteger(i) ? i : 0) & 7;

export const vertex = (i) => { const n = int3(i); return [n & 1 ? 1 : -1, n & 2 ? 1 : -1, n & 4 ? 1 : -1]; };
export const compass = (i) => { const n = int3(i); return `${n & 2 ? 'N' : 'S'}${n & 1 ? 'E' : 'W'}${n & 4 ? 'U' : 'D'}`; };
export const EDGES = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [1, 2, 4].filter((b) => !(i & b)).map((b) => [i, i | b]));
export const opposite = (i) => 7 - int3(i);
export const neighbours = (i) => [1, 2, 4].map((b) => int3(i) ^ b);
export const nodes = (depth) => 8 ** Math.max(0, Number.isInteger(depth) ? depth : 0);

const pt = (p) => [0, 1, 2].map((k) => (Array.isArray(p) && Number.isFinite(p[k]) ? p[k] : 0));
const num = (x) => (Number.isFinite(x) ? x : 0);
export function rotate(p, yaw, pitch) {
  const [x, y, z] = pt(p), a = num(yaw), b = num(pitch), cy = Math.cos(a), sy = Math.sin(a), cx = Math.cos(b), sx = Math.sin(b);
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
}
export function project(p, size, dist) {
  const [x, y, z] = pt(p), d = Math.max(2, num(dist)), s = d / (d - z), r = num(size);
  return { x: x * s * r, y: -y * s * r, s };
}

export default { vertex, compass, EDGES, opposite, neighbours, nodes, rotate, project };
