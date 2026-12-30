// Utility AI for battles. The same code plays computer opponents, auto-resolve and "delegate to staff".
import * as X from './battle.js';
import { BG } from './battle.js';
import { Heap } from './hex.js';
import { between } from './rng.js';
import { BATTERY, BATTLE, DIFFICULTY } from './rules.js';

const fields = new WeakMap(); // walking distance to a goal, so rivers and woods are steered around rather than into
function field(b, a, goal) {
  let m = fields.get(b.lvl); if (!m) fields.set(b.lvl, m = new Map()); const k = a + goal; if (m.has(k)) return m.get(k);
  const d = new Float64Array(BG.n).fill(999), q = new Heap(); d[goal] = 0; q.push(0, goal);
  while (q.size) { const [c, i] = q.pop(); if (c > d[i]) continue; for (let e = 0; e < 6; e++) { const j = BG.nb(i, e); if (j < 0) continue; let n = c + 1; if (b.cover[i] === 'w') n += a === 'inf' ? .3 : 1.6; if (b.river[i] && !b.bridge[i]) n += b.river[i] === 1 ? (a === 'art' ? 1.5 : .6) : a === 'art' ? 200 : 3.5; if (n < d[j]) { d[j] = n; q.push(n, j); } } }
  m.set(k, d); return d;
}
export function plan(b, side) { // posture and a goal cell for every unit
  const own = X.strength(b, side, false), foe = X.strength(b, X.other(b, side), false), wait = X.strength(b, side) - own, atk = side === b.att;
  const pts = b.obj.reduce((t, o) => t + (o.owner === side ? o.v : -o.v), 0);
  let mode = atk ? (own < foe * .75 && wait > own * .25 && b.hour < b.dusk - 4 ? 'gather' : 'attack') : own > foe * 1.6 || (pts < 0 && own > foe * .8) ? 'attack' : 'hold';
  return { mode, own, foe };
}
function goalOf(b, u, P, obj) {
  if (P.mode === 'attack') { let best = null, bs = 1e9; for (const o of obj) { const s = Math.min(60, field(b, X.arm(b, u), o.i)[u.i]) + (o.owner !== u.side ? 0 : near(b, { side: u.side, i: o.i }) <= 5 ? 6 : 30) - o.v * 1.2; if (s < bs) { bs = s; best = o; } } return best.i; }
  if (P.mode === 'gather') return u.i;
  if (u.post == null) u.post = u.i;
  for (const o of obj) if (o.owner !== u.side && BG.dist(o.i, u.i) <= 4) return o.i;
  let g = u.post, bd = 6; for (const o of obj) { const d = BG.dist(o.i, u.post); if (d < bd) { bd = d; g = o.i; } } if (bd <= 3) return g; if (bd < 6) return u.post;
  let best = u.post, bs = 1e9; for (const o of obj) { const s = field(b, X.arm(b, u), o.i)[u.i] - o.v * 2 + (o.owner === u.side ? 0 : 3); if (s < bs) { bs = s; best = o.i; } } return best; // late arrivals march to the nearest objective
}

export function* aiTurn(b, side = b.turn) { // yields arrays of events, one order at a time
  if (b.over) return; const P = plan(b, side), D = side === b.human ? DIFFICULTY.normal : DIFFICULTY[b.level] || DIFFICULTY.normal;
  if (P.mode === 'hold' || P.mode === 'attack') { // break off a hopeless action
    if (X.morale(b, side) < 22 && P.own < P.foe * .5 && b.level !== 'easy' && side !== b.human) { X.withdraw(b, side); yield [{ e: 'withdraw', side }]; return; }
  }
  const order = { art: 0, inf: 1, cav: 2 }, mine = b.units.filter(u => u.side === side && X.steady(u)).sort((a, c) => order[X.arm(b, a)] - order[X.arm(b, c)] || near(b, a) - near(b, c));
  for (const u of mine) { if (b.over) return; if (!X.steady(u) || u.acted) continue; yield* act(b, u, P, D); }
}
const near = (b, u) => Math.min(99, ...b.units.filter(e => e.side !== u.side && X.steady(e)).map(e => BG.dist(e.i, u.i)));

function threat(b, u, i, foes) { // expected casualties at a cell from guns in place and nearby infantry
  let t = 0; for (const e of foes) {
    const d = BG.dist(e.i, i), a = X.arm(b, e);
    if (a === 'art' && e.f === 'unl' && d <= X.range(b, e) && X.los(b, e.i, i)) t += X.fireEstimate(b, e, { ...u, i }) || 0;
    else if (a === 'inf' && d === 1) t += X.fireEstimate(b, e, { ...u, i }, e.i, 'line') * .8;
  } return t;
}
function targetWorth(b, e) { const a = X.arm(b, e); return (a === 'art' ? 1.5 : 1) * (e.st === 'shk' ? 1.35 : e.st === 'rout' ? .5 : 1) * (1 + (60 - Math.min(60, e.c)) / 120); }
function assaultValue(b, u, e, from, form) {
  const r = X.odds(b, u, e, from, form), a = X.arm(b, u), d = X.arm(b, e); let v = r >= 2 ? 16 : r >= 1.3 ? 9 + (r - 1.3) * 9 : r >= .95 ? (r - .95) * 14 : -14 * (1.05 - r);
  if (a === 'inf' && d === 'cav') v = Math.min(v, 1); if (a === 'cav' && d === 'inf' && e.f !== 'sq' && b.cover[e.i] === '.') v -= 5 * Math.max(0, .22 + .055 * b.types[e.t].q + e.c / 360 - .3) + 1;
  if (e.st === 'rout') v = Math.min(v, 5); if (d === 'art' && v > 0) v += 5;
  const canister = X.closingFire(b, e, u, from) / Math.max(u.m, 1); // what the charge will cost, and whether it will be stopped short
  if (canister) { const k = canister * BATTLE.cohesionPerLoss * BATTERY.closingShock * (1.25 - .05 * b.types[u.t].q); v -= canister * 30 + (u.c - k < BATTLE.shaken + 4 ? 14 : u.c - 1.4 * k < BATTLE.shaken ? 5 : 0); }
  return v * targetWorth(b, e);
}
function* act(b, u, P, D) {
  const seen = X.visible(b, u.side), foes = b.units.filter(e => e.side !== u.side && X.steady(e) && seen.has(e.id)), all = b.units.filter(e => e.side !== u.side && X.alive(e) && seen.has(e.id));
  const a = X.arm(b, u), q = b.types[u.t], obj = b.obj, goal = goalOf(b, u, P, obj), weak = u.st === 'shk' || u.c < 42, cavFoe = foes.filter(e => X.arm(b, e) === 'cav' && BG.dist(e.i, u.i) <= 6).reduce((t, e) => t + e.m, 0);
  const noise = () => D.noise ? between(b, -D.noise, D.noise) * .35 : 0;
  // guns already in battery
  if (a === 'art' && u.f === 'unl') {
    let best = null, bv = 0; for (const e of all) { const v = X.fireEstimate(b, u, e) * targetWorth(b, e) + noise(); if (v > bv) { bv = v; best = e; } }
    const danger = foes.some(e => X.arm(b, e) !== 'art' && BG.dist(e.i, u.i) === 1) && !b.units.some(f => f.side === u.side && f !== u && X.steady(f) && X.arm(b, f) !== 'art' && BG.dist(f.i, u.i) <= 1);
    if (best && !(danger && u.c < 45)) { yield X.fire(b, u, best); return; }
    const far = BG.dist(u.i, goal), close = Math.min(99, ...foes.map(e => BG.dist(e.i, u.i)));
    if (P.mode === 'attack' ? (close > X.range(b, u) && far > 2) || danger : danger) yield X.setForm(b, u, 'lim'); return;
  }
  // choose formation to move in
  if (a === 'inf' && u.f === 'sq' && cavFoe < 500) yield X.setForm(b, u, X.has(b, u, 'elan') ? 'att' : 'line');
  const FD = field(b, a, goal), R = X.reachable(b, u, u.mp, seen); let best = { v: -1e9, i: u.i };
  const forms = a === 'inf' ? u.f : a === 'cav' ? u.f : 'lim';
  for (const [i, r] of R) {
    if (r.blocked) continue; const d = Math.min(FD[i], 60); let v = -d * (P.mode === 'attack' ? 1.5 : P.mode === 'gather' ? .9 : 1.7) + noise();
    const cov = b.cover[i], dn = Math.min(99, ...foes.map(e => BG.dist(e.i, i))), left = u.mp - r.c;
    if (a === 'inf') v += cov === 'v' || cov === 'f' ? 2.2 : cov === 'w' ? (X.has(b, u, 'rigid') ? -.5 : 1) : 0; else if (cov !== '.') v -= 2.5;
    v += Math.min(4, b.lvl[i] - b.lvl[u.i]) * .25; if (b.river[i]) v -= b.bridge[i] ? .5 : 2.5;
    v -= threat(b, u, i, foes) / Math.max(u.m, 200) * 55;
    let fr = 0; for (let k = 0; k < 6; k++) { const j = BG.nb(i, k), f = j >= 0 && X.unitAt(b, j); if (f && f !== u && f.side === u.side && X.steady(f)) fr++; } v += Math.min(3, fr) * .7;
    if (weak) v += Math.min(dn, 5) * 2.2 - (dn <= 1 ? 6 : 0) - X.edgeDist(b, u.side, i) * .15;
    if (a === 'art') { // stand where targets lie at two or three hexes with a screen in front
      const T = Math.max(0, ...all.filter(e => BG.dist(e.i, i) >= 2).map(e => X.fireEstimate(b, { ...u, i, f: 'unl', c: u.c }, e, i, 'unl'))), now = left >= Math.min(X.changeCost(b, u), X.maxMp(b, u)) - 1e-6; v += Math.min(8, T / 9) * (now ? 1.4 : .7) + (dn <= 1 ? -9 : 0) + b.lvl[i] * .12;
      if (dn <= 3 && !now) v -= 4; // never end the hour limbered under the enemy's nose
      if (dn === 2 && !b.units.some(f => f.side === u.side && f !== u && X.arm(b, f) === 'inf' && X.steady(f) && BG.dist(f.i, i) <= 1)) v -= 5;
    } else if (!weak) {
      let att = 0, tg = null, kind = 0;
      for (const e of all) { if (BG.dist(e.i, i) > X.range(b, u)) continue;
        if (BG.dist(e.i, i) === 1 && u.st === 'ok' && left >= .5) { const w = assaultValue(b, u, e, i, forms); if (w > att) { att = w; tg = e; kind = 1; } }
        if (a === 'inf') { const w = X.fireEstimate(b, u, e, i) / 9 * targetWorth(b, e); if (w > att) { att = w; tg = e; kind = 2; } } }
      v += att; if (a === 'inf' && dn === 1 && P.mode === 'attack') v += 1.5;
      if (a === 'cav') { v -= dn > 1 ? 0 : kind === 1 ? 0 : 5; if (kind !== 1) v -= Math.abs(dn - 4) * .9 + (P.mode === 'attack' ? 0 : .3 * d); }
      if (v > best.v) { best = { v, i, tg, kind }; continue; }
    }
    if (v > best.v) best = { v, i };
  }
  if (best.i !== u.i) { yield X.move(b, u, best.i, seen); if (!X.steady(u)) return; }
  if (b.over) return;
  if (a === 'art') { const T = b.units.some(e => e.side !== u.side && X.alive(e) && BG.dist(e.i, u.i) <= X.range(b, u) && X.los(b, e.i, u.i)); if (T || P.mode !== 'attack') { yield X.setForm(b, u, 'unl'); if (X.canFire(b, u)) { let bt = null, bv = 0; for (const e of all) if (X.alive(e)) { const v = X.fireEstimate(b, u, e); if (v > bv) { bv = v; bt = e; } } if (bt) yield X.fire(b, u, bt); } } return; }
  // attack from the chosen cell, re-reading what is actually visible now
  const now = X.visible(b, u.side), adj = b.units.filter(e => e.side !== u.side && X.alive(e) && now.has(e.id) && BG.dist(e.i, u.i) <= X.range(b, u)); let av = .4, act = null;
  for (const e of adj) {
    if (!weak && X.canCharge(b, u) && BG.dist(e.i, u.i) === 1) { const w = assaultValue(b, u, e, u.i, u.f); if (w > av) { av = w; act = [1, e]; } }
    if (a === 'inf') { const line = u.f !== 'line' && u.f !== 'att' && u.mp >= X.changeCost(b, u) ? 'line' : u.f, w = X.fireEstimate(b, u, e, u.i, line) / 9 * targetWorth(b, e); if (w > av) { av = w; act = [2, e, line]; } }
  }
  if (act) { if (act[0] === 1) yield X.assault(b, u, act[1]); else { if (act[2] !== u.f) yield X.setForm(b, u, act[2]); yield X.fire(b, u, act[1]); } return; }
  if (a === 'inf') { // prepare for what comes next
    const dn = Math.min(99, ...foes.map(e => BG.dist(e.i, u.i))), infNear = foes.some(e => X.arm(b, e) !== 'cav' && BG.dist(e.i, u.i) <= 2);
    const want = cavFoe > 900 && !infNear && b.cover[u.i] === '.' && dn <= 4 ? 'sq' : dn <= 3 ? (X.has(b, u, 'elan') && P.mode === 'attack' ? 'att' : 'line') : P.mode === 'attack' ? (X.has(b, u, 'elan') && dn <= 6 ? 'att' : 'col') : 'line';
    if (want !== u.f) yield X.setForm(b, u, want);
  } else if (a === 'cav') { const dn = Math.min(99, ...foes.map(e => BG.dist(e.i, u.i))); const want = dn <= 7 ? 'chg' : 'ccol'; if (want !== u.f) yield X.setForm(b, u, want); }
}
export function autoTurn(b) { for (const _ of aiTurn(b)); X.endTurn(b); }
export function autoResolve(b, limit = 60) { if (b.phase === 'deploy') begin(b); let n = 0; while (!b.over && n++ < limit) autoTurn(b); return b; }
export function begin(b) { b.phase = 'fight'; return X.startTurn(b); }
