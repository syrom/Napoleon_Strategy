// Supply lines: cheapest wagon route from a magazine to every hex, and what cuts it.
import { Heap } from './hex.js';
import { CAMP, TERRAIN } from './rules.js';
import { key } from './campaign-data.js';
import { men, unitsAt } from './campaign.js';

/** Fortresses held by the enemy of `side`; each closes the roads around it until enough men mask it. */
export function forts(camp, s, side, known = false) {
  const G = camp.map.grid, out = [];
  for (const t of camp.map.towns) {
    if (!t.fort || s.towns[t.id].owner === side) continue; const g = s.units.filter(u => u.side !== side && u.hex === t.hex && men(u) > 0); if (!g.length) continue;
    const mask = s.units.filter(u => u.side === side && !u.fixed && G.dist(u.hex, t.hex) === 1).reduce((a, u) => a + men(u), 0);
    out.push({ t, hex: t.hex, mask, masked: mask >= CAMP.maskMen, zone: G.neighbors(t.hex) });
  }
  return out;
}
export function sources(camp, s, side) {
  const out = camp.map.towns.filter(t => t.base && s.towns[t.id].owner === side).map(t => ({ hex: t.hex, range: CAMP.supplyRange, name: t.name, main: true }));
  for (const t of camp.map.towns) if (t.depot && !t.base && s.towns[t.id].owner === side && t.owner === side) out.push({ hex: t.hex, range: CAMP.depotRange, name: t.name });
  for (const d of s.depots) if (d.side === side) out.push({ hex: d.hex, range: CAMP.depotRange, name: camp.map.townAt.get(d.hex)?.name || 'Field depot' });
  return out;
}
export function supplyMap(camp, s, side, known = null) { // Map hex -> {c, p, left, src}
  const m = camp.map, G = m.grid, own = new Set(), foe = new Set(), zoc = new Set(), res = new Map(), q = new Heap(), cut = [];
  for (const u of s.units) { if (men(u) <= 0) continue; if (u.side === side) own.add(u.hex); else if (!known || known.has(u.id)) { foe.add(u.hex); if (men(u) > 1500 && !u.fixed) for (const j of G.neighbors(u.hex)) zoc.add(j); } }
  const closed = new Map(); for (const f of forts(camp, s, side)) if (!f.masked) for (const j of f.zone) closed.set(j, f.t);
  const src = sources(camp, s, side).filter(x => !foe.has(x.hex)); src.forEach(x => { res.set(x.hex, { c: 0, p: -1, left: x.range, src: x }); q.push(-x.range, x.hex); });
  while (q.size) {
    const [neg, i] = q.pop(), r = res.get(i); if (-neg < r.left - 1e-9) continue;
    if (r.p >= 0 && !own.has(i) && (zoc.has(i) || closed.has(i))) { cut.push(i); continue; } // reached but not passable
    for (let k = 0; k < 6; k++) {
      const j = G.nb(i, k); if (j < 0 || foe.has(j)) continue; const e = key(i, j), road = m.roadSet.has(e) && !s.blown[e], rv = m.riverMap.get(e) || 0, br = m.bridgeSet.has(e) && !s.blown[e];
      let c = road ? CAMP.roadWagon : m.terrain[j] === 'm' ? CAMP.mountainWagon : CAMP.offWagon; if (rv > 1 && !br) continue; if (rv === 1 && !road) c += .6; if (s.weather.rain) c *= 1.15;
      const left = r.left - c; if (left < 0) continue; const o = res.get(j); if (!o || left > o.left + 1e-9) { res.set(j, { c: r.c + c, p: i, left, src: r.src }); q.push(-left, j); }
    }
  }
  res.cut = cut; res.closed = closed; res.sources = src; return res;
}
export function supplyLine(map, hex) { const p = []; if (!map.has(hex)) return p; let i = hex; while (i >= 0) { p.push(i); i = map.get(i).p; } return p; }
export const forage = (camp, s, hex, side) => { // men this hex can feed for a day
  const t = camp.map.townAt.get(hex), eaten = s.eaten[hex] || 0; return TERRAIN[camp.map.terrain[hex]].forage * (11000 + (t ? t.size * 5000 : 0)) * (camp.factions[side].forage ?? 1) * Math.max(.25, 1 - eaten * .25);
};
export function feed(camp, s, side, ev) { // end of day for one side
  const map = supplyMap(camp, s, side), by = new Map(); for (const u of s.units) if (u.side === side && men(u) > 0) by.set(u.hex, (by.get(u.hex) || 0) + men(u));
  for (const u of s.units) {
    if (u.side !== side || men(u) <= 0) continue; const inS = map.has(u.hex); u.sup = inS ? 2 : 0;
    if (inS) u.bread = Math.min(CAMP.bread, u.bread + 2);
    else if (u.fixed) u.bread = Math.max(0, u.bread - .25);
    else { const f = Math.min(1, forage(camp, s, u.hex, side) / by.get(u.hex)); u.sup = f >= 1 ? 1 : 0; u.bread = Math.max(0, u.bread - (1 - f)); s.eaten[u.hex] = (s.eaten[u.hex] || 0) + .5; }
    if (u.bread <= 0) { u.fat = Math.min(100, u.fat + 10); let n = 0; for (const e of u.els) { const x = Math.round(e.m * .03); e.m -= x; n += x; } s.strag[side] += n; if (n) ev.push({ e: 'hunger', u: u.id, side, n }); }
  }
}
