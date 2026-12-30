// The campaign turn: orders, marches, contact, battles, sieges, night. Pure logic on a plain JSON state.
import { Heap } from './hex.js';
import { rand, between, chance } from './rng.js';
import { TERRAIN, RIVER, CAMP, DAY_START, DUSK, skill } from './rules.js';
import { key } from './campaign-data.js';
import { supplyMap, forts, feed } from './supply.js';
import { observe, spy } from './recon.js';
import { makeBattle } from './battlefield.js';

export { key };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const men = u => { let n = 0; for (const e of u.els) n += e.m; return n; };
export const guns = u => u.els.reduce((a, e) => a + (e.g || 0), 0);
export const armMen = (camp, u, a) => u.els.reduce((n, e) => n + (camp.troopTypes[e.t].arm === a ? e.m : 0), 0);
export const isLight = (camp, u) => u.els.reduce((n, e) => n + (camp.troopTypes[e.t].traits.includes('light') ? e.m : 0), 0);
export const mounted = (camp, u) => u.els.every(e => e.m <= 0 || camp.troopTypes[e.t].arm === 'cav' || camp.troopTypes[e.t].traits.includes('horse'));
export const dayNo = s => s.turn;
export const live = u => men(u) > 0;
export const unitsAt = (s, h, side) => s.units.filter(u => u.hex === h && live(u) && (!side || u.side === side));
export const unit = (s, id) => s.units.find(u => u.id === id);
export const dateOf = (camp, s, d = s.turn) => new Date(Date.parse(camp.start + 'T12:00:00Z') + d * 864e5);
export const power = (camp, u) => u.els.reduce((n, e) => { const t = camp.troopTypes[e.t]; return n + (t.arm === 'art' ? (e.g || 0) * 110 : e.m * (t.arm === 'cav' ? 1.6 : 1)) * (.62 + .076 * t.q); }, 0) * (.35 + .65 * readiness(u) / 100);
/** Readiness 0-100: the ceiling for cohesion in battle. Fatigue and hunger lower it. */
export const readiness = u => clamp(Math.round(100 - u.fat * .55 - (u.bread < 2 ? (2 - u.bread) * 13 : 0)), 20, 100);
export const marchHours = (camp, u) => camp.factions[u.side].marchHours;

export function newGame(camp, { human, level = 'normal', seed = (Math.random() * 2 ** 31) | 0 }) {
  const s = { format: 'emperor-save', version: 1, campaign: camp.id, human, level, turn: 0, side: camp.first, rng: seed, units: [], towns: {}, depots: [], blown: {}, eaten: {}, orders: {}, corps: {}, intel: {}, dead: {}, strag: {}, pris: {}, lostGuns: {}, log: [], weather: {}, battles: [], pending: null, over: null };
  for (const f of camp.formations) s.units.push({ id: f.id, side: f.side, corps: f.corps, name: f.name, leader: f.leader, init: f.init, hex: f.hex, fixed: !!f.fixed, order: f.order || (f.fixed ? 'B' : 'M'), fat: f.fat || 0, bread: CAMP.bread, sup: 2, used: 0, els: f.els.map(e => ({ t: e.t, n: e.n, m: e.m, m0: e.m, ...(e.g ? { g: e.g, g0: e.g } : {}) })) });
  for (const t of camp.map.towns) s.towns[t.id] = { owner: t.owner, siege: 0 };
  for (const x of camp.map.sides) { s.intel[x] = {}; s.dead[x] = 0; s.strag[x] = 0; s.pris[x] = 0; s.lostGuns[x] = 0; s.corps[x] = []; }
  weather(camp, s); for (const x of camp.map.sides) { s.orders[x] = maxOrders(camp, s, x); observe(camp, s, x); } return s;
}
function weather(camp, s) { const w = camp.weather || {}, f = w.fixed?.[s.turn] || {}, a = rand(s), b = rand(s), c = rand(s); s.weather = { fog: f.fog ?? (a < (w.fog || 0) ? 8 + ((c * 3) | 0) : 0), rain: f.rain ?? (b < (w.rain || 0)) }; }
export const maxOrders = (camp, s, side) => Math.max(2, Math.round(camp.factions[side].orders * (side === s.human ? 1 : 1 + skill(camp.factions[side], s.level).orders)));
export const say = (s, side, text, hex = null, kind = '') => { s.log.push({ d: s.turn, side, text, hex, kind }); if (s.log.length > 400) s.log.shift(); };
const nameOf = (camp, h) => { const t = camp.map.townAt.get(h); if (t) return t.name; let b = null, bd = 99; for (const t of camp.map.towns) { const d = camp.map.grid.dist(t.hex, h); if (d < bd || (d === bd && t.size > b.size)) { bd = d; b = t; } } return b ? 'near ' + b.name : 'in open country'; };
export { nameOf };

// ---- marching ------------------------------------------------------------
export const passFort = (camp, s, side) => { const z = new Set(); for (const f of forts(camp, s, side)) if (!f.masked) z.add(f.hex); return z; };
export function stepHours(camp, s, u, a, b, cav = mounted(camp, u)) {
  const m = camp.map, e = key(a, b), T = TERRAIN[m.terrain[b]], blown = s.blown[e], road = m.roadSet.has(e) && !blown; let h = road ? T.road : T.off;
  if (cav) h *= CAMP.cavSpeed; if (u.order === 'B' && !cav) h *= CAMP.battleOrderSlow; else if (u.order === 'B') h *= 1.3; if (s.weather.rain) h *= CAMP.rainSlow;
  const rv = m.riverMap.get(e) || 0; if (rv > 1 && !(m.bridgeSet.has(e) && !blown)) h += RIVER[rv].hours * (cav ? .7 : 1); else if (rv === 1 && !road) h += RIVER[1].hours; return h;
}
const near = (camp, h, set) => { for (let k = 0; k < 6; k++) { const j = camp.map.grid.nb(h, k); if (j >= 0 && set.has(j)) return true; } return false; };
export function reach(camp, s, u, limit = CAMP.maxHours - u.used) { // Map hex -> {h, p}; uses only what the mover's side can see
  const G = camp.map.grid, out = new Map([[u.hex, { h: 0, p: -1 }]]); if (u.fixed) return out;
  const cav = mounted(camp, u), I = s.intel[u.side], foe = new Set(Object.values(I).filter(x => x.now).map(x => x.hex)), q = new Heap(); q.push(0, u.hex);
  const own = new Map(); for (const x of s.units) if (x.side === u.side && x !== u && live(x)) own.set(x.hex, (own.get(x.hex) || 0) + men(x)); const mine = men(u);
  while (q.size) {
    const [d, i] = q.pop(); if (d > out.get(i).h + 1e-9) continue; const z = near(camp, i, foe);
    for (let k = 0; k < 6; k++) {
      const j = G.nb(i, k); if (j < 0 || foe.has(j)) continue; let h = d + stepHours(camp, s, u, i, j, cav); if (z && near(camp, j, foe)) h += CAMP.zocHours;
      if (h > limit + 1e-6) continue; const o = out.get(j); if (!o || h < o.h - 1e-9) { out.set(j, { h, p: i }); q.push(h, j); }
    }
  }
  for (const [i, r] of out) if (i !== u.hex && (own.get(i) || 0) + mine > CAMP.stackMen) r.full = true; return out;
}
export const route = (R, h) => { const p = []; while (h >= 0) { p.unshift(h); h = R.get(h).p; } return p; };
export const needsOrder = (s, u) => !s.corps[u.side].includes(u.corps);
export const canCommand = (s, u) => !u.fixed && live(u) && u.side === s.side && !s.over && (!needsOrder(s, u) || s.orders[u.side] > 0);
function command(s, u) { if (needsOrder(s, u)) { if (s.orders[u.side] < 1) return false; s.orders[u.side]--; s.corps[u.side].push(u.corps); } return true; }
export function march(camp, s, u, to) { // -> {path, contact, took}
  const R = reach(camp, s, u), t = R.get(to); if (!t || t.full || to === u.hex || !canCommand(s, u)) return null; command(s, u);
  const path = route(R, to), G = camp.map.grid, done = [u.hex], took = []; let contact = null; const cav = mounted(camp, u); u.patrol = 0;
  for (let i = 1; i < path.length; i++) {
    const h = path[i]; if (unitsAt(s, h).some(x => x.side !== u.side)) { contact = h; break; }
    const foe = new Set(Object.values(s.intel[u.side]).filter(x => x.now).map(x => x.hex)); u.used = Math.min(12, u.used + stepHours(camp, s, u, u.hex, h, cav) + (near(camp, u.hex, foe) && near(camp, h, foe) ? CAMP.zocHours : 0)); u.hex = h; done.push(h); const c = seize(camp, s, u); if (c) took.push(c);
    const hid = s.units.filter(x => x.side !== u.side && live(x) && G.dist(x.hex, h) <= 1 && !s.intel[u.side][x.id]?.now); observe(camp, s, u.side);
    if (hid.length && i < path.length - 1) { contact = hid[0].hex; break; }
  }
  while (unitsAt(s, u.hex, u.side).reduce((a, x) => a + men(x), 0) > CAMP.stackMen && done.length > 1) { done.pop(); u.hex = done[done.length - 1]; }
  observe(camp, s, u.side); observe(camp, s, camp.enemy(u.side)); return { path: done, contact, took };
}
function seize(camp, s, u) {
  for (let i = s.depots.length - 1; i >= 0; i--) if (s.depots[i].hex === u.hex && s.depots[i].side !== u.side) { s.depots.splice(i, 1); u.bread = CAMP.bread; say(s, null, `${corpsName(u)} captures a field depot ${nameOf(camp, u.hex)}.`, u.hex, 'town'); }
  const t = camp.map.townAt.get(u.hex); if (!t || s.towns[t.id].owner === u.side) return null; s.towns[t.id].owner = u.side; s.towns[t.id].siege = 0; if (t.depot) u.bread = CAMP.bread;
  if (t.vp >= 2) say(s, null, `${corpsName(u)} takes ${t.name}${t.depot ? ' and its magazine' : ''}.`, t.hex, 'town'); return t.name;
}
export const corpsName = u => u.corps === u.name ? u.name : /Garrison/.test(u.corps) ? u.name : `${u.leader} (${u.corps})`;
export function setOrder(camp, s, u, o) { const c = camp.factions[u.side].deployHours * (mounted(camp, u) ? .5 : 1); if (u.fixed || u.order === o || u.used + c > CAMP.maxHours || !canCommand(s, u)) return false; command(s, u); u.used += c; u.order = o; return true; }
export function patrol(camp, s, u) { if (isLight(camp, u) < 350 || u.used > 9 || u.patrol || s.orders[u.side] < CAMP.patrolCost || s.side !== u.side) return null; s.orders[u.side] -= CAMP.patrolCost; u.used += 2; u.patrol = 1; return observe(camp, s, u.side); }
export function sendSpy(camp, s, side, hex) { if (s.orders[side] < CAMP.spyCost) return null; s.orders[side] -= CAMP.spyCost; return spy(camp, s, side, hex); }
export function depotCheck(camp, s, u) {
  const t = camp.map.townAt.get(u.hex); if (!t) return 'A depot needs a town.'; if (s.towns[t.id].owner !== u.side) return 'The town is not yours.'; if (s.depots.some(d => d.hex === u.hex) || (t.depot && t.owner === u.side) || t.base && s.towns[t.id].owner === u.side) return 'There is a magazine here already.';
  if (s.orders[u.side] < CAMP.depotCost) return `This takes ${CAMP.depotCost} orders.`; if (!supplyMap(camp, s, u.side).has(u.hex)) return 'The town must be connected to your supply net.'; return '';
}
export function buildDepot(camp, s, u) { if (depotCheck(camp, s, u)) return false; s.orders[u.side] -= CAMP.depotCost; s.depots.push({ hex: u.hex, side: u.side }); say(s, u.side, `A field depot is set up at ${nameOf(camp, u.hex)}.`, u.hex, 'supply'); return true; }
export function bridgesNear(camp, s, u) { const G = camp.map.grid, out = []; for (let k = 0; k < 6; k++) { const j = G.nb(u.hex, k), e = key(u.hex, j); if (j >= 0 && camp.map.bridgeSet.has(e)) out.push({ to: j, e, blown: !!s.blown[e] }); } return out; }
export function bridgeWork(camp, s, u, e) { // blow a standing bridge or repair a broken one
  if (u.used > 8 || mounted(camp, u) && s.blown[e] || s.orders[u.side] < CAMP.bridgeCost || s.side !== u.side) return ''; s.orders[u.side] -= CAMP.bridgeCost;
  if (s.blown[e]) { delete s.blown[e]; u.used += 4; say(s, null, `${corpsName(u)} restores a bridge ${nameOf(camp, u.hex)}.`, u.hex, 'bridge'); return 'repaired'; }
  u.used += 3; if (chance(s, .7)) { s.blown[e] = 1; say(s, null, `${corpsName(u)} destroys a bridge ${nameOf(camp, u.hex)}.`, u.hex, 'bridge'); return 'blown'; } return 'failed';
}

// ---- battle --------------------------------------------------------------
export function approachHours(camp, s, u, hex) { const e = key(u.hex, hex), rv = camp.map.riverMap.get(e) || 0; if (rv > 1 && !(camp.map.bridgeSet.has(e) && !s.blown[e])) return Infinity; return Math.min(2.5, stepHours(camp, s, { ...u, order: 'M' }, u.hex, hex) * .5) + (rv > 1 ? .7 : 0); }
export function attackers(camp, s, hex, side) { // everyone who could join an attack on a hex today
  return s.units.filter(u => u.side === side && live(u) && !u.fixed && camp.map.grid.dist(u.hex, hex) === 1).map(u => ({ u, h: u.used + approachHours(camp, s, u, hex) })).filter(x => x.h <= 9.5 && (!needsOrder(s, x.u) || s.orders[side] > 0)).sort((a, b) => a.h - b.h);
}
export function attack(camp, s, hex, ids) { // creates s.pending
  const side = s.side, A = attackers(camp, s, hex, side).filter(x => ids.includes(x.u.id)), D = unitsAt(s, hex, camp.enemy(side)); if (!A.length || !D.length || s.pending) return null;
  const ok = A.filter(x => command(s, x.u)); if (!ok.length) return null; const t0 = Math.ceil(ok[0].h), G = camp.map.grid, t = camp.map.townAt.get(hex);
  const groups = ok.map(x => ({ uid: x.u.id, side, dir: G.dirTo(hex, x.u.hex), arr: DAY_START + Math.max(t0, Math.ceil(x.h)), order: x.u.order }));
  s.pending = { hex, att: side, def: D[0].side, hour: DAY_START + t0, groups, fort: t?.fort && D.some(u => u.fixed) ? t.fort : 0, seed: (rand(s) * 2 ** 31) | 0, place: nameOf(camp, hex) }; return s.pending;
}
/** Can the defender slip away before contact? Returns chance and expected loss share. */
export function evadeInfo(camp, s) { const p = s.pending, D = unitsAt(s, p.hex, p.def), A = p.groups.map(g => unit(s, g.uid)); if (D.some(u => u.fixed || u.fat >= 85)) return null; // garrisons and exhausted troops cannot slip away
  const to = retreatHex(camp, s, D, p.hex, p.att); if (to < 0) return null; const ac = A.reduce((n, u) => n + armMen(camp, u, 'cav'), 0), dc = D.reduce((n, u) => n + armMen(camp, u, 'cav'), 0); return { to, loss: clamp(.015 + ac / 60000 - dc / 90000, .005, .08) }; }
export function evade(camp, s) {
  const p = s.pending, i = evadeInfo(camp, s); if (!i) return null; const D = unitsAt(s, p.hex, p.def); let n = 0;
  for (const u of D) { for (const e of u.els) { const x = Math.round(e.m * i.loss); e.m -= x; n += x; } u.hex = i.to; u.fat = Math.min(100, u.fat + 10); u.order = 'M'; u.used = Math.min(12, Math.max(u.used, p.hour - 6) + 3); }
  s.dead[p.def] += n; s.pris[p.def] += Math.round(n * .6); occupy(camp, s, p, p.groups.map(g => g.uid), 10); say(s, null, `${D.map(corpsName).join(', ')} withdraws from ${p.place} and loses ${fmt(n)} men in the rearguard.`, p.hex, 'battle'); s.pending = null; refresh(camp, s); return { n, to: i.to };
}
const fmt = n => n.toLocaleString('en-GB');
function occupy(camp, s, p, ids, hour) { // attackers move in, as far as stacking allows
  let m = 0; for (const id of ids) { const u = unit(s, id); if (!live(u)) continue; u.used = Math.min(12, Math.max(u.used, hour)); if (m + men(u) <= CAMP.stackMen) { m += men(u); u.hex = p.hex; seize(camp, s, u); } }
}
export function openBattle(camp, s) { // reinforcements marching to the guns are drawn here, once
  const p = s.pending, G = camp.map.grid; if (!p.rolled) {
    p.rolled = true; const inb = new Set(p.groups.map(g => g.uid)); for (const u of unitsAt(s, p.hex, p.def)) { inb.add(u.id); p.groups.push({ uid: u.id, side: p.def, dir: null, arr: p.hour, order: u.order }); }
    for (const u of s.units) {
      if (inb.has(u.id) || !live(u) || u.fixed || p.fort && u.side === p.def) continue; const cav = mounted(camp, u), d = G.dist(u.hex, p.hex); if (d > (cav ? 3 : 2)) continue;
      const h = walk(camp, s, u, p.hex, u.side === p.att ? p.def : p.att); if (h == null) continue; const lead = Math.max(u.init, 0) * .15 * (u.side === s.human ? 1 : skill(camp.factions[u.side], s.level).coordination) + (d === 1 ? .1 : 0) + (camp.factions[u.side].initiative || 0);
      if (!chance(s, clamp(lead, .05, .95))) continue; const start = u.side === s.side ? Math.max(u.used, p.hour - 6) : p.hour - 6, arr = Math.ceil(DAY_START + start + h.t + between(s, .5, 2.5)); if (arr > DUSK - 2) continue;
      p.groups.push({ uid: u.id, side: u.side, dir: h.dir, arr, order: 'M', guns: 1 });
    }
  }
  const groups = p.groups.map(g => { const u = unit(s, g.uid); return { ...g, cap: readiness(u), els: u.els.map((e, ei) => ({ ...e, ei, c: readiness(u) })) }; });
  return makeBattle({ camp, hex: p.hex, att: p.att, def: p.def, groups, hour: p.hour, dusk: DUSK, fogUntil: s.weather.fog, rain: s.weather.rain, fort: p.fort, seed: p.seed, human: s.human, level: s.level });
}
function walk(camp, s, u, hex, foeSide) { // hours to a battlefield, avoiding other enemies
  const G = camp.map.grid, best = new Map([[u.hex, 0]]), q = new Heap(), v = { ...u, order: 'M' }; q.push(0, u.hex); const bad = new Set(s.units.filter(x => x.side !== u.side && live(x) && x.hex !== hex).map(x => x.hex));
  const from = new Map(); while (q.size) { const [d, i] = q.pop(); if (i === hex) return { t: d, dir: G.dirTo(hex, from.get(i) ?? u.hex) }; if (d > best.get(i)) continue; for (const j of G.neighbors(i)) { if (bad.has(j)) continue; const h = d + stepHours(camp, s, v, i, j); if (h > 8) continue; if (!best.has(j) || h < best.get(j)) { best.set(j, h); from.set(j, i); q.push(h, j); } } } return null;
}
export function retreatHex(camp, s, units, from, foeSide, away = null) { // best neighbouring hex to fall back to, -1 if surrounded
  const G = camp.map.grid, side = units[0].side, sup = supplyMap(camp, s, side), n = units.reduce((a, u) => a + men(u), 0), foes = new Set(s.units.filter(u => u.side === foeSide && live(u)).map(u => u.hex)); let best = -1, bs = -1e9;
  for (const j of G.neighbors(from)) {
    if (foes.has(j)) continue; const e = key(from, j), rv = camp.map.riverMap.get(e) || 0; if (rv > 1 && !(camp.map.bridgeSet.has(e) && !s.blown[e])) continue; if (unitsAt(s, j, side).reduce((a, u) => a + men(u), 0) + n > CAMP.stackMen * 1.25) continue;
    let sc = 0; for (const f of foes) { const d = G.dist(f, j); if (d === 1) sc -= 3; else if (d === 2) sc -= 1; } sc += sup.has(j) ? 3 : 0; if (camp.map.roadSet.has(e)) sc += 1.5; if (away != null) sc += G.dist(j, away) * 1.5; const h = camp.factions[side].home; if (h) sc += (h === 'n' ? -1 : h === 's' ? 1 : 0) * (G.xy(j)[1] - G.xy(from)[1]) * .8; if (sc > bs) { bs = sc; best = j; }
  }
  return best;
}
export function closeBattle(camp, s, b) { // write losses back, retreat the beaten side, pursue
  const p = s.pending, W = b.over.winner, L = W === p.att ? p.def : p.att, end = b.over.hour, rep = { d: s.turn, hex: p.hex, place: p.place, att: p.att, def: p.def, winner: W, how: b.over.how, hour: p.hour, end, men: {}, loss: {}, pris: {}, guns: {}, units: {}, fort: p.fort };
  const present = p.groups.filter(g => b.units.some(u => u.uid === g.uid && u.st !== 'wait'));
  for (const x of [p.att, p.def]) { rep.men[x] = 0; rep.loss[x] = 0; rep.pris[x] = b.pris[x]; rep.guns[x] = b.guns[x]; rep.units[x] = present.filter(g => g.side === x).map(g => corpsName(unit(s, g.uid))); }
  for (const e of b.units) {
    const u = unit(s, e.uid), o = u.els[e.ei]; if (e.st === 'wait') continue; rep.men[u.side] += e.m0; let lost = e.m0 - e.m; const gone = e.st === 'gone';
    if (gone && e.m > 0 && b.types[e.t].arm !== 'art') { lost += Math.round(e.m * .4); }
    const back = Math.round(lost * (u.side === W ? .3 : .18)); lost -= back; o.m = Math.max(0, e.m0 - lost); rep.loss[u.side] += lost; if (o.g) { const g = o.g; o.g = Math.max(0, e.g); if (!o.g) { if (o.m) { rep.loss[u.side] += Math.round(o.m * .5); o.m = 0; } } s.lostGuns[u.side] += g - o.g; }
    if (o.m < o.m0 * .06) { rep.loss[u.side] += o.m; o.m = 0; }
  }
  const wu = present.filter(g => g.side === W).map(g => unit(s, g.uid)), lu = present.filter(g => g.side === L).map(g => unit(s, g.uid)).filter(live), hrs = clamp(end - 6, 0, 12);
  for (const u of [...wu, ...lu]) { u.fat = clamp(u.fat + (u.side === W ? 7 : 14) + (end - p.hour) * .8, 0, 100); u.used = Math.max(u.used, hrs); }
  // pursuit: steady cavalry of the winner against the retreating columns
  if (lu.length && (b.over.how !== 'withdrew' || true)) {
    const fresh = b.units.filter(u => u.side === W && u.st === 'ok' && b.types[u.t].arm === 'cav').reduce((n, u) => n + u.m * (b.types[u.t].traits.includes('light') ? 2 : 1), 0), base = b.over.how === 'broken' ? .07 : b.over.how === 'withdrew' ? .02 : .01; const total = lu.reduce((n, u) => n + men(u), 0), k = clamp(base + fresh / Math.max(total, 3000) * (b.over.how === 'broken' ? .12 : .035), 0, .3); let n = 0;
    for (const u of lu) for (const e of u.els) { const x = Math.round(e.m * k * between(s, .6, 1.4)); e.m -= x; n += x; if (e.g && b.over.how === 'broken') { const g = Math.min(e.g, Math.round(e.g * k * 2)); e.g -= g; rep.guns[L] += g; s.lostGuns[L] += g; } } rep.pursuit = n; rep.loss[L] += n; rep.pris[L] += Math.round(n * .7);
  }
  if (L === p.def || p.fort) {
    const stay = L === p.def ? lu.filter(u => u.hex === p.hex) : []; if (L === p.def) {
      const fix = stay.filter(u => u.fixed), mob = stay.filter(u => !u.fixed); if (fix.length && b.over.how === 'dusk' && b.obj[0].owner === L) { rep.held = true; } else {
        for (const u of fix) surrender(s, u, rep, L); if (mob.length) { const to = retreatHex(camp, s, mob, p.hex, p.att); if (to < 0) { for (const u of mob) surrender(s, u, rep, L); rep.trapped = true; } else for (const u of mob) { u.hex = to; u.order = 'M'; seize(camp, s, u); } }
        occupy(camp, s, p, [...new Set(present.filter(g => g.side === W && (!g.guns || true)).map(g => g.uid))], hrs);
      }
    }
  }
  if (L === p.att) for (const u of lu) { u.order = 'M'; if (unitsAt(s, u.hex, W).length) { const to = retreatHex(camp, s, [u], u.hex, W, p.hex); if (to >= 0) u.hex = to; } }
  for (const g of present) if (g.guns && g.side === p.def && W === p.def) { const u = unit(s, g.uid); if (live(u) && unitsAt(s, p.hex, W).reduce((a, x) => a + men(x), 0) + men(u) <= CAMP.stackMen) u.hex = p.hex; }
  for (const x of [p.att, p.def]) { s.dead[x] += rep.loss[x]; s.pris[x] += rep.pris[x]; }
  s.battles.push(rep); say(s, null, `Battle of ${p.place.replace('near ', '')}: ${camp.factions[W].adj || camp.factions[W].name} victory. Losses: ${camp.map.sides.map(x => `${camp.factions[x].adj || camp.factions[x].name} ${fmt(rep.loss[x])}`).join(', ')}.`, p.hex, 'battle');
  s.pending = null; s.units = s.units.filter(u => { if (live(u) && !u.fixed && men(u) < Math.max(400, u.els.reduce((n, e) => n + e.m0, 0) * .09)) { s.dead[u.side] += men(u); for (const e of u.els) e.m = 0; } return live(u); }); refresh(camp, s); return rep;
}
function surrender(s, u, rep, L) { const n = men(u); rep.loss[L] += n; rep.pris[L] += n; s.lostGuns[L] += guns(u); rep.guns[L] += guns(u); for (const e of u.els) { e.m = 0; if (e.g) e.g = 0; } }
function refresh(camp, s) { for (const x of camp.map.sides) observe(camp, s, x); checkEnd(camp, s); }

// ---- sieges, night, victory ----------------------------------------------
export function sieges(camp, s, side, ev) { // fortresses of the enemy surrounded by `side`
  for (const f of forts(camp, s, side)) {
    const st = s.towns[f.t.id], G = camp.map.grid, near = s.units.filter(u => u.side === side && !u.fixed && live(u) && G.dist(u.hex, f.hex) === 1), g = near.reduce((n, u) => n + guns(u), 0), gar = unitsAt(s, f.hex).filter(u => u.side !== side), n = gar.reduce((a, u) => a + men(u), 0);
    if (f.mask < Math.max(CAMP.maskMen, n * 1.1)) { st.siege = Math.max(0, st.siege - 1); continue; } st.siege++; const p = clamp((.05 + .05 * st.siege + g * .0025 + (f.mask > n * 4 ? .08 : 0) + (gar.some(u => !u.fixed) ? .06 : 0)) / f.t.fort, .01, .6);
    if (chance(s, p)) { const u = near.sort((a, b) => men(b) - men(a))[0]; for (const x of gar) { const k = men(x); s.dead[x.side] += k; s.pris[x.side] += k; s.lostGuns[x.side] += guns(x); for (const e of x.els) { e.m = 0; if (e.g) e.g = 0; } } s.units = s.units.filter(live); st.owner = side; st.siege = 0; say(s, null, `${f.t.name} capitulates to ${corpsName(u)}: ${fmt(n)} men lay down their arms.`, f.hex, 'siege'); ev.push({ e: 'siege', side, town: f.t.name, n, hex: f.hex }); }
  }
}
export function endPhase(camp, s) { // current side is done; returns events
  const ev = []; if (s.pending || s.over) return ev; sieges(camp, s, s.side, ev); const foe = camp.enemy(s.side);
  if (s.side === camp.first) { s.side = foe; } else { night(camp, s, ev); s.side = camp.first; } s.corps[s.side] = []; s.orders[s.side] = maxOrders(camp, s, s.side); refresh(camp, s); return ev;
}
function night(camp, s, ev) {
  for (const x of camp.map.sides) feed(camp, s, x, ev);
  for (const h of Object.keys(s.eaten)) { s.eaten[h] -= .15; if (s.eaten[h] <= 0) delete s.eaten[h]; }
  for (const u of s.units) { const m = marchHours(camp, u); u.fat = clamp(u.fat + (u.used < 1 ? -CAMP.recoverRest : u.used <= m * .6 ? -CAMP.recoverMarch : u.used > m ? (u.used - m) * CAMP.fatigueHour : 0), 0, 100); u.used = 0; u.patrol = 0;
    if (u.fat > 45 && !u.fixed) { let n = 0; for (const e of u.els) { const k = Math.round(e.m * (u.fat - 45) / 100 * .06); e.m -= k; n += k; } s.strag[u.side] += n; } }
  s.turn++; if (s.turn >= camp.days) { s.turn = camp.days - 1; finish(camp, s, 'time'); return; } weather(camp, s); ev.push({ e: 'day' });
}
export function score(camp, s) { // from the attacker's point of view
  const A = camp.victory.attacker, D = camp.enemy(A), per = camp.victory.lossPoint || 1000, towns = camp.map.towns.reduce((n, t) => n + (s.towns[t.id].owner === A ? t.vp : 0), 0), won = Math.round((s.dead[D] + s.strag[D] * .5) / per), lost = Math.round((s.dead[A] + s.strag[A] * .5) / per);
  return { towns, won, lost, total: towns + won - lost };
}
/** The victory table that applies: a campaign may give the player of one side a table of its own. */
export const victoryLevels = (camp, side) => camp.victory.sides?.[side] || camp.victory.levels;
export function verdict(camp, s) { const v = score(camp, s).total, L = victoryLevels(camp, s.human), m = L.length / 2 - .5; let i = L.findIndex(l => v >= l[0]); if (i < 0) i = L.length - 1; return { i, text: L[i][1], side: i < m ? camp.victory.attacker : i > m ? camp.enemy(camp.victory.attacker) : null }; }
export function fieldMen(s, side) { return s.units.reduce((n, u) => n + (u.side === side && !u.fixed ? men(u) : 0), 0); }
/** Below this share of its first strength a field army has ceased to exist and the campaign ends. */
export const collapseShare = camp => camp.victory.collapse ?? CAMP.collapse;
function checkEnd(camp, s) { if (s.over) return; for (const x of camp.map.sides) { const start = camp.formations.reduce((n, f) => n + (f.side === x && !f.fixed ? f.els.reduce((a, e) => a + e.m, 0) : 0), 0); if (fieldMen(s, x) < start * (collapseShare(camp))) finish(camp, s, 'destroyed', x); } }
function finish(camp, s, how, side = null) { const v = verdict(camp, s); s.over = { how, side, ...score(camp, s), text: v.text, winner: v.side }; if (how === 'destroyed') { const w = camp.enemy(side), L = victoryLevels(camp, s.human); s.over.winner = w; s.over.text = w === camp.victory.attacker ? L[0][1] : L[L.length - 1][1]; } }
