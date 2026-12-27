// Seeded generator whose whole state is one integer, so saved games replay identically.
export function rand(s) { // s: object holding .rng
  s.rng = (s.rng + 0x6D2B79F5) | 0; let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (s, a, b) => a + (b - a) * rand(s);
export const chance = (s, p) => rand(s) < p;
