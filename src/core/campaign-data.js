// Validates a campaign file and prepares fast lookups. The core knows nothing about 1806; everything comes from here.
import { Grid } from './hex.js';
import { DIFFICULTY, TERRAIN, TRAITS } from './rules.js';
import { unpackFine } from './battlefield.js';

const isInt = Number.isInteger;
export function validate(d) { // returns a list of readable problems, empty when the file is usable
  const e = [], need = (c, m) => { if (!c && e.length < 25) e.push(m); };
  if (!d || typeof d !== 'object') return ['This is not a campaign file.'];
  need(d.format === 'emperor-campaign', '"format" must be "emperor-campaign".'); need(d.version === 1, '"version" must be 1.');
  for (const k of ['id', 'title', 'start', 'first']) need(typeof d[k] === 'string' && d[k], `"${k}" is missing.`);
  need(!isNaN(Date.parse(d.start)), '"start" must be a date such as 1806-10-08.'); need(isInt(d.days) && d.days > 0 && d.days < 200, '"days" must be a whole number.');
  const m = d.map || {}, n = m.cols * m.rows; need(isInt(m.cols) && isInt(m.rows) && n > 0 && n <= 20000, '"map.cols" and "map.rows" must be whole numbers.');
  need(m.hexKm > 0, '"map.hexKm" is missing.'); need(typeof m.terrain === 'string' && m.terrain.length === n, `"map.terrain" needs ${n} letters.`);
  if (typeof m.terrain === 'string') need([...m.terrain].every(c => TERRAIN[c]), '"map.terrain" may only contain ' + Object.keys(TERRAIN).join(' ') + '.');
  const sides = Object.keys(d.factions || {}); need(sides.length === 2, '"factions" must define exactly two sides.'); need(sides.includes(d.first), '"first" must name one of the sides.');
  for (const s of sides) for (const k of ['name', 'color', 'marchHours', 'deployHours', 'orders', 'breakPoint']) need(d.factions[s][k] != null, `factions.${s}.${k} is missing.`);
  for (const s of sides) for (const [l, v] of Object.entries(d.factions[s].difficulty || {})) { need(DIFFICULTY[l], `factions.${s}.difficulty: unknown level "${l}".`); for (const [k, x] of Object.entries(v)) need(k !== 'name' && k in (DIFFICULTY[l] || {}) && Number.isFinite(x), `factions.${s}.difficulty.${l}.${k} is not a known number.`); }
  const hex = i => isInt(i) && i >= 0 && i < n, tid = new Set();
  for (const k of ['towns', 'roads', 'bridges', 'riverSides']) need(Array.isArray(m[k]), `"map.${k}" must be a list.`);
  for (const t of m.towns || []) { need(t.id && hex(t.hex) && t.name, `Town ${t.id || t.name || '?'} needs id, name and a hex on the map.`); need(sides.includes(t.owner), `Town ${t.id} has an unknown owner.`); need(!tid.has(t.id), `Town id ${t.id} is used twice.`); tid.add(t.id); }
  for (const k of ['roads', 'bridges']) for (const r of m[k] || []) need(hex(r[0]) && hex(r[1]), `map.${k} contains a hex outside the map.`);
  const T = d.troopTypes || {}; for (const [k, t] of Object.entries(T)) { need(['inf', 'cav', 'art'].includes(t.arm), `Troop type ${k}: "arm" must be inf, cav or art.`); need(t.q >= 1 && t.q <= 10, `Troop type ${k}: quality "q" must be 1 to 10.`); for (const x of t.traits || []) need(TRAITS[x], `Troop type ${k}: unknown trait "${x}".`); }
  const F = new Set(); need(Array.isArray(d.formations) && d.formations.length, '"formations" is empty.');
  for (const f of d.formations || []) { need(f.id && !F.has(f.id), `Formation id ${f.id} is missing or used twice.`); F.add(f.id); need(sides.includes(f.side), `Formation ${f.id}: unknown side.`); need(hex(f.hex) || tid.has(f.hex), `Formation ${f.id}: start hex is not on the map.`); need(Array.isArray(f.els) && f.els.length, `Formation ${f.id} has no troops.`); for (const x of f.els || []) { need(T[x.t], `Formation ${f.id}: unknown troop type "${x.t}".`); need(x.m > 0, `Formation ${f.id}: "${x.n}" has no men.`); } }
  const V = d.victory || {}, table = (L, w) => {
    const ok = Array.isArray(L) && L.length > 1 && L.every(l => Array.isArray(l) && Number.isFinite(l[0]) && typeof l[1] === 'string');
    need(ok, `${w} must list at least two entries [points, text].`); need(!ok || L.every((l, i) => !i || l[0] < L[i - 1][0]), `${w} must run from the highest number of points to the lowest.`);
  };
  need(sides.includes(V.attacker), '"victory.attacker" must name one of the sides.'); table(V.levels, '"victory.levels"');
  for (const [k, L] of Object.entries(V.sides || {})) { need(sides.includes(k), `"victory.sides" names an unknown side "${k}".`); table(L, `"victory.sides.${k}"`); }
  need(V.collapse == null || V.collapse > 0 && V.collapse < 1, '"victory.collapse" must lie between 0 and 1.');
  if (m.fine) need(m.fine.data && m.fine.cols >= 24 && m.fine.rows >= 20, '"map.fine" is incomplete.');
  return e;
}
export const key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a;
export async function prepare(d) {
  const bad = validate(d); if (bad.length) { const x = new Error(bad[0]); x.problems = bad; throw x; }
  const m = d.map, G = m.grid = new Grid(m.cols, m.rows), sides = new Map(); m.sides = Object.keys(d.factions);
  for (const [h, k, c] of m.riverSides) { const j = G.nb(h, k); if (j >= 0) sides.set(key(h, j), Math.max(c, sides.get(key(h, j)) || 0)); }
  m.riverMap = sides; m.river = (h, k) => { const j = G.nb(h, k); return j < 0 ? 0 : sides.get(key(h, j)) || 0; };
  m.roadSet = new Set(m.roads.map(r => key(r[0], r[1]))); m.bridgeSet = new Set(m.bridges.map(r => key(r[0], r[1])));
  m.townAt = new Map(m.towns.map(t => [t.hex, t])); d.town = Object.fromEntries(m.towns.map(t => [t.id, t]));
  for (const f of d.formations) if (typeof f.hex === 'string') f.hex = d.town[f.hex].hex;
  for (const t of Object.values(d.troopTypes)) t.traits ||= [];
  d.enemy = s => m.sides[0] === s ? m.sides[1] : m.sides[0]; if (m.fine) await unpackFine(m.fine); return d;
}
