// Fog of war. Each side only knows what its patrols, spies and townspeople report.
import { CAMP, skill } from './rules.js';
import { rand, between, chance } from './rng.js';
import { men, armMen, isLight, dayNo } from './campaign.js';

const rnd = v => v < 1000 ? Math.round(v / 100) * 100 : Math.round(v / 500) * 500;
export function sightLevels(camp, s, side) { // unit id -> 1 presence, 2 estimate, 3 detail
  const G = camp.map.grid, mine = s.units.filter(u => u.side === side && men(u) > 0), out = new Map(), k = side === s.human ? 1 : skill(camp.factions[side], s.level).scout;
  const foes = s.units.filter(u => u.side !== side && men(u) > 0);
  for (const e of foes) {
    let lv = 0;
    for (const u of mine) {
      const d = G.dist(u.hex, e.hex); if (d <= 1) { lv = 3; break; } if (u.fixed) continue;
      const lc = isLight(camp, u); if (lc < 350) continue; const reach = CAMP.scoutRange + (u.patrol ? 2 : 0) + (k > 1.1 ? 1 : 0) - (k < .9 ? 1 : 0); if (d > reach) continue;
      const scr = foes.filter(x => G.dist(x.hex, e.hex) <= 1).reduce((a, x) => a + isLight(camp, x), 0); lv = Math.max(lv, scr > lc * 1.6 && d > 2 ? 1 : 2);
    }
    if (lv < 1) for (const t of camp.map.towns) if (s.towns[t.id].owner === side && t.owner === side && G.dist(t.hex, e.hex) <= 1) { lv = 1; break; } // word from the townspeople
    if (lv) out.set(e.id, lv);
  }
  return out;
}
export function observe(camp, s, side) { // write what is seen now into the side's notebook
  const I = s.intel[side], G = camp.map.grid, now = sightLevels(camp, s, side), seen = new Set(), fresh = [];
  for (const u of s.units) if (u.side === side && men(u) > 0) for (const h of G.within(u.hex, 1)) seen.add(h);
  for (const [id, lv] of now) {
    const u = s.units.find(x => x.id === id), o = I[id], n = men(u), was = o && o.day === dayNo(s) && o.now;
    const est = lv === 3 ? n : lv === 2 ? (o?.lv >= 2 && o.day === dayNo(s) ? o.est : rnd(n * between(s, .8, 1.2))) : o?.est || 0;
    I[id] = { hex: u.hex, day: dayNo(s), lv, est, now: true, cav: armMen(camp, u, 'cav') > n * .6 }; if (!was) fresh.push(id);
  }
  for (const id of Object.keys(I)) if (!now.has(id)) { const u = s.units.find(x => x.id === id); I[id].now = false; if (!u || men(u) <= 0 || (seen.has(I[id].hex) && !I[id].spy)) delete I[id]; else if (seen.has(I[id].hex)) delete I[id]; }
  return fresh;
}
export const knownIds = (s, side) => new Set(Object.keys(s.intel[side]).filter(k => s.intel[side][k].now));
export function spy(camp, s, side, hex) { // agents report from up to three hexes around a point; some reports are wrong
  const G = camp.map.grid, I = s.intel[side], out = [], p = camp.factions[side].spies ?? .5;
  for (const u of s.units) {
    if (u.side === side || men(u) <= 0 || G.dist(u.hex, hex) > 3 || I[u.id]?.now) continue; if (!chance(s, p)) continue;
    const wrong = chance(s, .2), near = G.neighbors(u.hex), h = wrong && near.length ? near[(rand(s) * near.length) | 0] : u.hex;
    I[u.id] = { hex: h, day: dayNo(s), lv: 2, est: rnd(men(u) * (wrong ? between(s, .5, 1.7) : between(s, .85, 1.15))), now: false, spy: true, cav: armMen(camp, u, 'cav') > men(u) * .6 }; out.push(u.id);
  }
  return out;
}
/** Hexes a side can observe today, for drawing the fog of war. */
export function seenHexes(camp, s, side) {
  const G = camp.map.grid, out = new Set(); for (const u of s.units) { if (u.side !== side || men(u) <= 0) continue; const d = !u.fixed && isLight(camp, u) >= 350 ? CAMP.scoutRange + (u.patrol ? 2 : 0) : 1; for (const h of G.within(u.hex, d)) out.add(h); }
  for (const t of camp.map.towns) if (t.owner === side && s.towns[t.id].owner === side) for (const h of G.within(t.hex, 1)) out.add(h); return out;
}
