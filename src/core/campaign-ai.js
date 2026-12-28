// Campaign opponent. It reads only its own side's intelligence notebook, never the true position of hidden units.
import * as C from './campaign.js';
import { Heap } from './hex.js';
import { TERRAIN, CAMP, DIFFICULTY, skill } from './rules.js';
import { between } from './rng.js';
import { supplyMap, forts } from './supply.js';

const memo = new WeakMap(); // distance fields depend only on the map and the bridges
function field(camp, s, to) { // infantry hours by road to a hex, enemies ignored
  let m = memo.get(camp); const sig = Object.keys(s.blown).join(); if (!m || m.sig !== sig) memo.set(camp, m = { sig }); if (m[to]) return m[to];
  const G = camp.map.grid, d = new Float64Array(G.n).fill(1e6), q = new Heap(), u = { order: 'M', els: [{ t: Object.keys(camp.troopTypes).find(k => camp.troopTypes[k].arm === 'inf'), m: 1 }] }, S = { ...s, weather: {} }; d[to] = 0; q.push(0, to);
  while (q.size) { const [c, i] = q.pop(); if (c > d[i]) continue; for (const j of G.neighbors(i)) { const n = c + C.stepHours(camp, S, u, j, i, false); if (n < d[j]) { d[j] = n; q.push(n, j); } } }
  return m[to] = d;
}
const estPower = (camp, i) => (i.est || 6000) * (i.cav ? 1.75 : 1.12);
export function picture(camp, s, side) { // what the staff believes about the enemy
  const at = new Map(); for (const [id, i] of Object.entries(s.intel[side])) { const age = s.turn - i.day; if (age > 3) continue; const w = i.now ? 1 : .75 ** age; at.set(i.hex, (at.get(i.hex) || 0) + estPower(camp, i) * w); } return at;
}
const around = (G, map, h, d) => { let n = 0; for (const [x, v] of map) { const k = G.dist(x, h); if (k <= d) n += v * (k <= 1 ? 1 : .6); } return n; };

/** Returns the next order for the side to move: {a:'attack'|'march'|'order'|'spy'|'patrol'|'depot'|'blow'|'end', ...}. */
export function aiStep(camp, s) {
  const side = s.side, F = camp.factions[side], D = side === s.human ? DIFFICULTY.normal : skill(F, s.level), G = camp.map.grid, A = camp.ai?.[side] || { stance: 'advance', goals: [] }, M = s.ai && s.ai.t === s.turn && s.ai.side === side ? s.ai : (s.ai = { t: s.turn, side, done: [], fails: [], goal: {}, spied: 0 });
  const foe = picture(camp, s, side), own = new Map(), units = s.units.filter(u => u.side === side && C.live(u) && !u.fixed); for (const u of units) own.set(u.hex, (own.get(u.hex) || 0) + C.power(camp, u));
  const adv = A.stance === 'advance', hot = h => s.units.some(u => u.side !== side && u.hex === h && s.intel[side][u.id]?.now);
  // 1. attacks that promise success
  let best = null; for (const [h, p] of foe) {
    if (!hot(h) || M.fails.includes(h)) continue; const J = C.attackers(camp, s, h, side).filter(x => x.u.fat < 75); if (!J.length) continue; const t = camp.map.townAt.get(h), fort = t?.fort && s.units.some(u => u.fixed && u.hex === h && u.side !== side) ? t.fort : 0;
    const mine = J.reduce((n, x) => n + C.power(camp, x.u) * (x.h > 6 ? .8 : 1), 0) + around(G, own, h, 2) * .12, help = around(G, foe, h, 2) - p, ter = { p: 1, h: 1.08, w: 1.1, k: 1.18, m: 1.25 }[camp.map.terrain[h]], r = mine / Math.max(400, (p + help * (adv ? .3 : .4)) * ter * (1 + fort * .5)) * (1 + (D.noise ? between(s, -.03, .03) * D.noise : 0)), need = (adv ? 1.15 : 1.3) + (fort ? .8 : 0);
    if (r > need && J[0].h < 8.5) { const v = r + (t ? t.vp * .05 : 0); if (!best || v > best.v) best = { v, h, J }; }
  }
  if (best) { let sum = 0; const p = foe.get(best.h) * 2.6 + 3000, ids = []; for (const x of best.J) { ids.push(x.u.id); sum += C.power(camp, x.u); if (sum > p) break; } M.fails.push(best.h); return { a: 'attack', hex: best.h, ids }; }
  // 2. eyes: a spy towards the least known goal, patrols by the light cavalry
  if (!M.spied && s.orders[side] > 5) { M.spied = 1; const g = A.goals.map(x => camp.town[x]).filter(t => t && s.towns[t.id].owner !== side).sort((a, b) => dist0(G, units, a.hex) - dist0(G, units, b.hex))[1]; if (g) return { a: 'spy', hex: g.hex }; }
  // 3. marches, leading corps first
  const todo = units.filter(u => !M.done.includes(u.id) && C.canCommand(s, u)); if (!todo.length) return { a: 'end' };
  todo.sort((a, b) => (C.needsOrder(s, a) ? 1 : 0) - (C.needsOrder(s, b) ? 1 : 0) || nearFoe(G, foe, a.hex) - nearFoe(G, foe, b.hex) || b.init - a.init);
  const u = todo[0]; M.done.push(u.id); const hold = A.hold?.[u.id]; if (hold && s.turn < hold && nearFoe(G, foe, u.hex) > 4) return aiStep(camp, s);
  if (!M.goal[u.corps]) M.goal[u.corps] = pick(camp, s, side, u, units, foe, A, adv, M); const goal = M.goal[u.corps], fd = field(camp, s, goal.hex);
  const nf0 = nearFoe(G, foe, u.hex), limit = Math.min(CAMP.maxHours, F.marchHours + (goal.urgent && u.fat < 22 ? 2.5 : u.fat > 70 ? -5 : u.fat > 45 ? -2.5 : 0)) - u.used, R = C.reach(camp, s, u, Math.max(0, limit)), sup = M.sup ||= [...supplyMap(camp, s, side).keys()], net = new Set(sup), me = C.power(camp, u);
  const closed = new Map(forts(camp, s, side).filter(f => !f.masked || f.mask - C.men(u) < CAMP.maskMen).map(f => [f.hex, f])); let bh = u.hex, bv = -1e9;
  for (const [h, r] of R) {
    if (r.full) continue; const threat = around(G, foe, h, 1), wide = around(G, foe, h, 2), mates = around(G, own, h, 1) - (G.dist(h, u.hex) <= 1 ? me : 0), local = mates + me; let v = -fd[h] * 1.0;
    const ratio = wide > 0 ? local / wide : 9; if (wide > 0) v += ratio < .6 ? -14 * (1 - ratio) - (adv ? 0 : 4) : ratio > 1.4 ? 3 : 0; if (threat > 0 && ratio > 1) v += adv ? 4 : 1.5; if (!adv && threat > local * 1.15) v -= 8;
    v += Math.min(4, mates / 7000) * (adv ? .8 : 1.3); if (!net.has(h)) v -= 2 + (4 - u.bread) * 1.6; const t = camp.map.townAt.get(h); if (t && s.towns[t.id].owner !== side) v += Math.min(6, 1 + t.vp * .4) * (foe.has(h) ? 0 : 1); if (t && s.towns[t.id].owner === side && !adv) v += Math.min(3, t.vp * .12);
    for (const [fh] of closed) if (G.dist(fh, h) === 1 && C.men(u) > 5000 && C.men(u) < 9000 && s.turn > 1) v += 3; v += (D.noise ? between(s, -.12, .12) * D.noise : 0); v -= Math.max(0, r.h - F.marchHours) * .4; if (own.get(h) && h !== u.hex) v -= .4; const tr = camp.map.terrain[h]; if (threat > local) v += tr === 'h' || tr === 'k' ? 1 : 0;
    if (v > bv + 1e-6) { bv = v; bh = h; }
  }
  if (bh !== u.hex) return { a: 'march', id: u.id, to: bh, then: nearFoe(G, foe, bh) <= 2 };
  const nf = nf0; if (nf <= 2 && u.order === 'M' && !C.mounted(camp, u) && u.used + F.deployHours <= CAMP.maxHours) return { a: 'order', id: u.id, o: 'B' };
  if (nf > 3 && u.order === 'B' && u.used + F.deployHours < 6) return { a: 'order', id: u.id, o: 'M' };
  if (!C.depotCheck(camp, s, u) && s.orders[side] >= CAMP.depotCost + 1 && adv) return { a: 'depot', id: u.id };
  if (!adv && nf <= 2 && s.level !== 'easy') { const b = C.bridgesNear(camp, s, u).find(b => !b.blown && around(G, foe, b.to, 1) > around(G, own, u.hex, 1) * .8); if (b && s.orders[side] > 0 && u.used <= 8) return { a: 'blow', id: u.id, e: b.e }; }
  return aiStep(camp, s);
}
const dist0 = (G, us, h) => Math.min(99, ...us.map(u => G.dist(u.hex, h))), nearFoe = (G, foe, h) => Math.min(99, ...[...foe.keys()].map(x => G.dist(x, h)));
function pick(camp, s, side, u, units, foe, A, adv, M) { // one objective for the whole corps
  const G = camp.map.grid, corps = units.filter(x => x.corps === u.corps), p = corps.reduce((n, x) => n + C.power(camp, x), 0), T = A.goals.map(id => camp.town[id]).filter(Boolean), taken = Object.entries(M.goal).filter(([k]) => k !== u.corps).map(([, g]) => g.hex); let best = null;
  const add = (hex, val, urgent) => { const d = field(camp, s, hex)[u.hex] / 8, v = val / (1.6 + d) / (1 + taken.filter(h => G.dist(h, hex) <= 1).length * (adv ? .35 : .12)); if (!best || v > best.v) best = { hex, v, urgent }; };
  const P = A.plan?.[u.corps] || []; let lead = null; // the module's plan for this corps
  if (adv) { const t = P.map(id => camp.town[id]).find(t => t && s.towns[t.id].owner !== side); if (t) lead = t.hex; } else { const e = P.filter(e => e[0] <= s.turn).at(-1); if (e && camp.town[e[1]]) lead = camp.town[e[1]].hex; }
  if (lead != null) { const f = around(G, foe, lead, 1); add(lead, adv ? (f > p * 2.2 ? 8 : 20) : f > p * 3 ? 10 : 75, adv || nearFoe(G, foe, lead) < 7); }
  if (adv) {
    for (const t of T) if (s.towns[t.id].owner !== side) { const f = around(G, foe, t.hex, 1); add(t.hex, 6 + t.vp * .7 + (t.fort ? -t.fort * 3 : 0) - (f > p * 1.8 ? 5 : 0), true); }
    for (const [h, f] of foe) { const t = camp.map.townAt.get(h); if (!(t?.fort)) { const sent = units.filter(x => x.corps !== u.corps && M.goal[x.corps]?.hex === h).reduce((n, x) => n + C.power(camp, x), 0); add(h, sent > f * 1.7 ? 2 : 8 + Math.min(12, f / 2500), true); } }
  } else {
    const total = [...foe.values()].reduce((a, b) => a + b, 0), mine = units.reduce((n, x) => n + C.power(camp, x), 0), mass = units.map(x => [x.hex, units.reduce((n, y) => n + C.power(camp, y) / (2 + G.dist(x.hex, y.hex)), 0)]).sort((a, b) => b[1] - a[1])[0][0];
    for (const t of T) { const f = around(G, foe, t.hex, 2), o = s.towns[t.id].owner === side, near = nearFoe(G, foe, t.hex); add(t.hex, 5 + t.vp * .45 + (o ? (near <= 6 ? 6 : 1) : f < p ? 7 : -3) + Math.max(0, 6 - G.dist(t.hex, mass)) * 1.1 - (f > p * 2.2 ? 9 : 0), near < 7); }
    for (const [h, f] of foe) if (f * 1.35 < around(G, units.reduce((m, x) => m.set(x.hex, (m.get(x.hex) || 0) + C.power(camp, x)), new Map()), h, 3)) add(h, 14, true);
    if (s.turn > 5 && total > mine * 1.4) for (const id of A.fallback || []) if (camp.town[id]) add(camp.town[id].hex, 16, true);
  }
  return best || { hex: u.hex, v: 0 };
}
/** Applies an order; returns {event, battle}. The UI animates, the simulator does not. */
export function apply(camp, s, o) {
  const u = o.id && C.unit(s, o.id);
  switch (o.a) {
    case 'attack': return { battle: C.attack(camp, s, o.hex, o.ids) };
    case 'march': { const r = C.march(camp, s, u, o.to); if (r && o.then && u.order === 'M' && !C.mounted(camp, u)) C.setOrder(camp, s, u, 'B'); return { march: r, u }; }
    case 'order': C.setOrder(camp, s, u, o.o); return {}; case 'spy': C.sendSpy(camp, s, s.side, o.hex); return {};
    case 'depot': C.buildDepot(camp, s, u); return {}; case 'blow': C.bridgeWork(camp, s, u, o.e); return {}; default: return { end: true };
  }
}
/** Would the computer rather slip away than fight? */
export function wantsEvade(camp, s) {
  const p = s.pending, i = C.evadeInfo(camp, s); if (!i || s.level === 'easy' && p.def !== s.human && s.turn % 2) return false; const G = camp.map.grid, d = C.unitsAt(s, p.hex, p.def).reduce((n, u) => n + C.power(camp, u), 0), a = p.groups.filter(g => g.side === p.att).reduce((n, g) => n + C.power(camp, C.unit(s, g.uid)), 0);
  const near = s.units.filter(u => u.side === p.def && u.hex !== p.hex && G.dist(u.hex, p.hex) <= 2 && !u.fixed).reduce((n, u) => n + C.power(camp, u) * u.init * .14, 0), t = camp.map.townAt.get(p.hex); return (d + near) * (1.35 + (t ? t.vp * .02 : 0)) < a;
}
