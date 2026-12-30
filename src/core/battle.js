// Tactical battle: hourly turns on 360 m hexes. Pure logic, no DOM. State is plain JSON.
import { Grid, Heap, opp } from './hex.js';
import { rand, between, chance } from './rng.js';
import { FORM, GUN, BATTERY, COVER, BATTLE as B, DIFFICULTY } from './rules.js';

export const BG = new Grid(B.w, B.h);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const has = (b, u, t) => b.types[u.t].traits.includes(t);
export const arm = (b, u) => b.types[u.t].arm;
export const alive = u => u.st === 'ok' || u.st === 'shk' || u.st === 'rout';
export const steady = u => u.st === 'ok' || u.st === 'shk';
export const other = (b, s) => s === b.att ? b.def : b.att;
export const unitAt = (b, i) => b.units.find(u => u.i === i && alive(u));
export const stateName = u => u.st === 'rout' ? 'Routed' : u.st === 'shk' ? 'Shaken' : u.c > 75 ? 'Steady' : 'Wavering';

function occupancy(b) { const m = new Map(); for (const u of b.units) if (alive(u)) m.set(u.i, u); return m; }
export function maxMp(b, u) {
  if (u.st === 'rout') return 0;
  let m = FORM[u.f].mp; if (u.f === 'lim' && has(b, u, 'horse')) m = BATTERY.horseMp;
  if (b.rain && u.f !== 'sq' && m > 2) m -= 1; return m;
}
export function changeCost(b, u) { const a = arm(b, u); return a === 'art' ? (has(b, u, 'horse') ? BATTERY.horseUnlimber : BATTERY.unlimber) : a === 'cav' ? 1 : has(b, u, 'elan') ? 1 : has(b, u, 'rigid') ? 2 : 1; }

export function stepCost(b, u, from, to) {
  const a = arm(b, u), cov = b.cover[to], free = has(b, u, 'skirmish'); let c = 1;
  if (cov === 'w') c = a === 'inf' ? (free ? 1 : u.f === 'line' ? 2 : 1.5) : a === 'cav' ? 3 : 3;
  else if (cov === 'v' || cov === 'f') c = u.f === 'line' ? 1.5 : 1;
  const up = b.lvl[to] - b.lvl[from]; if (up >= 2) c += up >= 4 ? 2 : 1;
  if (b.river[to] && !b.bridge[to]) c += b.river[to] === 1 ? (a === 'art' ? 2 : 1) : a === 'art' ? 99 : 50;
  return c;
}
const zocOf = (b, occ, i, side) => { for (let k = 0; k < 6; k++) { const j = BG.nb(i, k), u = j >= 0 && occ.get(j); if (u && u.side !== side && steady(u) && u.f !== 'lim' && u.f !== 'ccol') return true; } return false; };

export function reachable(b, u, mp = u.mp, blind = null) { // Map cell -> {c, p}
  const out = new Map([[u.i, { c: 0, p: -1 }]]); if (u.st === 'rout' || mp <= 0 || u.f === 'unl') return out;
  const occ = occupancy(b), q = new Heap(); q.push(0, u.i);
  while (q.size) {
    const [d, i] = q.pop(); if (d > out.get(i).c) continue;
    const z = zocOf(b, occ, i, u.side);
    for (let k = 0; k < 6; k++) {
      const j = BG.nb(i, k); if (j < 0) continue; const o = occ.get(j);
      if (o && o.side !== u.side && !(blind && !blind.has(o.id))) continue;
      let c = stepCost(b, u, i, j);
      if (c >= 50) { if (c >= 99 || i !== u.i || mp < maxMp(b, u)) continue; c = mp; } // ford: the whole hour
      if (z && zocOf(b, occ, j, u.side)) c += 2;
      const n = d + c; if (n > mp + 1e-6) { if (!(i === u.i && mp >= maxMp(b, u) && n < 50)) continue; }
      const t = Math.min(n, mp); if (!out.has(j) || t < out.get(j).c - 1e-6) { out.set(j, { c: t, p: i }); q.push(t, j); }
    }
  }
  for (const [i] of out) if (i !== u.i && occ.has(i)) { const o = occ.get(i); if (!(blind && !blind.has(o.id) && o.side !== u.side)) out.get(i).blocked = true; }
  return out;
}
export function pathTo(reach, i) { const p = []; while (i >= 0) { p.unshift(i); i = reach.get(i).p; } return p; }

const losMemo = new WeakMap();
export function los(b, a, c) {
  let m = losMemo.get(b.lvl); if (!m) losMemo.set(b.lvl, m = new Map());
  const k = a < c ? a * 480 + c : c * 480 + a; if (m.has(k)) return m.get(k);
  const L = BG.line(a, c), h1 = b.lvl[a] + .35, h2 = b.lvl[c] + .35; let ok = true;
  for (let s = 1; s < L.length - 1; s++) { const i = L[s]; if (i < 0) continue; const h = h1 + (h2 - h1) * s / (L.length - 1); if (b.lvl[i] + (b.cover[i] === '.' ? 0 : .8) > h + .35) { ok = false; break; } }
  m.set(k, ok); return ok;
}
export const sightRange = b => b.hour < b.fogUntil ? B.fogSight : b.rain ? 7 : B.sight;
export function visible(b, side) {
  const s = new Set(), r = sightRange(b), mine = b.units.filter(u => u.side === side && alive(u));
  for (const e of b.units) {
    if (!alive(e) || e.side === side) continue;
    for (const u of mine) { const d = BG.dist(u.i, e.i); if (d <= 1 || (d <= r && (b.cover[e.i] !== 'w' || d <= 2) && los(b, u.i, e.i))) { s.add(e.id); break; } }
  }
  return s;
}
export function flankOf(b, d, from) { // 0 front, 1 flank, 2 rear
  if (d.f === 'sq') return 0; const k = BG.dirTo(d.i, from), x = Math.min((k - d.d + 6) % 6, (d.d - k + 6) % 6); return x <= 1 ? 0 : x === 2 ? 1 : 2;
}
const cf = u => .45 + .55 * u.c / 100;
const qf = (b, u) => .62 + .076 * b.types[u.t].q;
const diff = (b, side) => side === b.human ? 1 : b.edge?.[side] ?? DIFFICULTY[b.level]?.combat ?? 1;
export function range(b, u) { return arm(b, u) === 'art' ? (has(b, u, 'heavygun') ? 4 : 3) : has(b, u, 'rifle') ? 2 : 1; }

export function fireEstimate(b, u, t, from = u.i, form = u.f) {
  const d = BG.dist(from, t.i), a = arm(b, u); if (d < 1 || d > range(b, u) || a === 'cav') return 0;
  if (d > 1 && !los(b, from, t.i)) return 0;
  let v;
  if (a === 'art') { if (form !== 'unl') return 0; v = u.g * (GUN[d] || 0) * (b.rain ? .7 : 1); }
  else {
    v = u.m * FORM[form].fire * (b.rain ? .45 : 1); const cov = b.cover[from] !== '.';
    if (has(b, u, 'skirmish')) v *= cov ? 1.4 : 1.25;
    if (has(b, u, 'rigid')) v *= cov ? .75 : form === 'line' ? 1.12 : 1;
    if (d === 2) v *= .5;
  }
  v *= qf(b, u) * cf(u) * (u.st === 'shk' ? .5 : 1) * diff(b, u.side);
  const f = FORM[t.f]; v *= a === 'art' ? f.vsGun : f.vsMusket;
  v *= arm(b, t) === 'inf' ? COVER[b.cover[t.i]] : b.cover[t.i] === 'f' ? .5 : b.cover[t.i] === '.' ? 1 : .85;
  if (has(b, t, 'skirmish')) v *= .7;
  v *= 1 - clamp((b.lvl[t.i] - b.lvl[from]) * .06, 0, .3);
  const fl = flankOf(b, t, from); if (fl && a !== 'art') v *= 1.25;
  return Math.min(v, t.m * .3);
}

export function odds(b, a, d, from = a.i, form = a.f) { // attacker strength / defender strength without luck
  const aa = arm(b, a), da = arm(b, d), cov = b.cover[d.i], fl = flankOf(b, d, from);
  let sa = Math.min(a.m, 2200) * qf(b, a) * cf(a) * FORM[form].melee * diff(b, a.side);
  let sd = Math.min(d.m, 2200) * qf(b, d) * cf(d) * diff(b, d.side);
  if (aa === 'cav') sa *= B.cavMass * (has(b, a, 'heavy') ? 1.25 : 1) * (has(b, a, 'impetuous') ? 1.12 : 1);
  if (da === 'cav') sd *= B.cavMass * (has(b, d, 'heavy') ? 1.12 : 1) * (d.f === 'ccol' ? .75 : 1);
  for (const [x, w] of [[a, 1], [d, 2]]) { const g = has(b, x, 'guard') ? 1.2 : has(b, x, 'grenadier') ? 1.12 : 1; if (w === 1) sa *= g; else sd *= g; }
  if (form === 'att' && has(b, a, 'elan')) sa *= 1.15;
  if (aa === 'cav') {
    if (da === 'inf') { sa *= d.f === 'sq' ? B.squareVsCav : d.f === 'col' ? 1.3 : 1; if (cov === 'w') sa *= .4; else if (cov !== '.') sa *= .25; }
    else if (da === 'art') sa *= cov === '.' ? 1.9 : .8;
    if (fl && d.f !== 'sq') sa *= B.cavFlank;
  } else {
    if (da === 'inf') { sd *= { line: 1, att: .95, col: .72, sq: .7 }[d.f]; sd *= cov === 'w' ? 1.25 : cov === 'v' ? 1.5 : cov === 'f' ? 1.9 : 1; if (has(b, a, 'rigid') && cov !== '.') sa *= .75; }
    else if (da === 'art') sa *= 1.5; else sa *= .6;
    if (fl === 1) sa *= B.flank; else if (fl === 2) sa *= B.rear;
  }
  if (cov === 'f') sd *= 1 + .25 * (b.fort || 0);
  if (d.st === 'shk') sa *= 1.45; if (d.st === 'rout') sa *= 3;
  sa *= 1 - clamp((b.lvl[d.i] - b.lvl[from]) * .06, 0, .3);
  if (b.river[from] || b.river[d.i]) sa *= b.bridge[from] || b.bridge[d.i] ? .7 : .75;
  let ns = 0, nd = 0;
  for (let k = 0; k < 6; k++) { const j = BG.nb(d.i, k); if (j < 0) continue; const u = unitAt(b, j); if (!u || u === a || !steady(u) || arm(b, u) === 'art') continue; if (u.side === a.side) ns++; else nd++; }
  return sa * (1 + ns * B.support) / Math.max(1, sd * (1 + nd * .06));
}

function hit(b, u, n, ev, mult = 1) { // apply casualties and the loss of order that follows
  n = Math.round(Math.min(u.m, n)); if (n <= 0) return 0; const q = b.types[u.t].q, share = n / Math.max(u.m, 1);
  u.m -= n; u.hit = 1; b.loss[u.side] += n;
  if (u.g) { const g = Math.min(u.g, Math.round(u.g * share * .8 * rand(b) * 2)); u.g -= g; }
  let k = share * B.cohesionPerLoss * (1.25 - .05 * q) * mult; if (has(b, u, 'reluctant') && u.m < u.m0 * .8) k *= 1.3;
  shake(b, u, k, ev); return n;
}
function shake(b, u, k, ev) {
  if (!alive(u)) return; u.c = clamp(u.c - k, 0, 100); const r = has(b, u, 'guard') ? 5 : B.rout, was = u.st;
  if (u.m < Math.max(40, u.m0 * .12)) { u.st = 'gone'; ev.push({ e: 'gone', u: u.id }); }
  else if (u.c < r) { u.st = 'rout'; if (arm(b, u) === 'inf') u.f = 'col'; else if (arm(b, u) === 'cav') u.f = 'ccol'; else u.f = 'lim'; }
  else if (u.c < B.shaken) u.st = 'shk';
  if (u.st === 'rout' && was !== 'rout') {
    ev.push({ e: 'rout', u: u.id });
    for (let j = 0; j < 6; j++) { const i = BG.nb(u.i, j), f = i >= 0 && unitAt(b, i); if (f && f.side === u.side && steady(f) && !has(b, f, 'guard')) { f.c = Math.max(0, f.c - 6); if (f.c < B.shaken) f.st = 'shk'; } }
  }
}
function retreat(b, u, from, n, ev) { // fall back up to n hexes away from an attacker
  const path = [u.i];
  for (let s = 0; s < n; s++) {
    let best = -1, bs = -1e9;
    for (let k = 0; k < 6; k++) {
      const j = BG.nb(u.i, k); if (j < 0 || unitAt(b, j) || (b.river[j] === 2 && !b.bridge[j])) continue;
      let near = 0; for (let q = 0; q < 6; q++) { const x = BG.nb(j, q), e = x >= 0 && unitAt(b, x); if (e && e.side !== u.side && steady(e)) near++; }
      const sc = BG.dist(j, from) * 3 - near * 2 - edgeDist(b, u.side, j) * .7; if (sc > bs && BG.dist(j, from) >= BG.dist(u.i, from)) { bs = sc; best = j; }
    }
    if (best < 0) return { path, stuck: s === 0 }; u.i = best; path.push(best);
  }
  return { path, stuck: false };
}
export function edgeDist(b, side, i) { // hexes to the side's own edge
  const [x, y] = BG.xy(i), v = b.home[side]; const [cx, cy] = [21, 15.5]; return Math.max(0, 12 - ((x - cx) * v[0] + (y - cy) * v[1]) / 1.6);
}
function face(b, u, to) { if (u.f !== 'sq' && to !== u.i) u.d = BG.dirTo(u.i, to); }

// ---- orders -------------------------------------------------------------
export function setForm(b, u, f) {
  if (u.f === f || u.st !== 'ok' && f !== 'col' && f !== 'lim' && u.st !== 'shk') return []; const c = changeCost(b, u);
  if (u.acted || u.mp < Math.min(c, maxMp(b, u) || c) && u.f !== 'unl') return [];
  if (u.f === 'sq' && u.mp < 1) return []; const frac = u.f === 'unl' ? 1 : u.mp / Math.max(1, maxMp(b, u));
  u.f = f; const m = maxMp(b, u); u.mp = f === 'unl' ? 0 : Math.max(0, Math.min(Math.floor(m * frac), m - c));
  return [{ e: 'form', u: u.id, f }];
}
export function move(b, u, to, blind = null) {
  const r = reachable(b, u, u.mp, blind), t = r.get(to); if (!t || t.blocked || to === u.i || u.acted) return [];
  let path = pathTo(r, to); const ev = []; let stop = null;
  for (let s = 1; s < path.length; s++) { const o = unitAt(b, path[s]); if (o && o.side !== u.side) { path = path.slice(0, s); stop = o; break; } }
  while (path.length > 1 && unitAt(b, path[path.length - 1])) path.pop();
  const end = path[path.length - 1]; if (end !== u.i) { u.mp = Math.max(0, u.mp - r.get(end).c); if (path.length > 1) face(b, { ...u, i: path[path.length - 2] }, end), u.d = BG.dirTo(path[path.length - 2], end); u.i = end; u.moved = 1; if (b.river[end] === 2 && !b.bridge[end]) shake(b, u, 14, ev); }
  if (stop) { u.mp = 0; face(b, u, stop.i); ev.push({ e: 'ambush', u: u.id, t: stop.id }); }
  capture(b, u); ev.unshift({ e: 'move', u: u.id, path }); return ev;
}
function capture(b, u) { if (steady(u) && arm(b, u) !== 'art') for (const o of b.obj) if (o.i === u.i && o.owner !== u.side) { o.owner = u.side; } }
export function turnTo(b, u, d) { if (u.f !== 'sq' && !u.acted) { u.d = d; return [{ e: 'face', u: u.id }]; } return []; }
export const canFire = (b, u) => steady(u) && !u.acted && (arm(b, u) === 'inf' || (arm(b, u) === 'art' && u.f === 'unl'));
export function fire(b, u, t) {
  if (!canFire(b, u) || !alive(t)) return []; const e = fireEstimate(b, u, t); if (e <= 0) return [];
  const ev = []; face(b, u, t.i); u.acted = true; u.mp = 0; const n = hit(b, t, e * between(b, .6, 1.4), ev);
  ev.unshift({ e: 'fire', u: u.id, t: t.id, n, gun: arm(b, u) === 'art' }); check(b); return ev;
}
export const canCharge = (b, u) => u.st === 'ok' && !u.acted && u.f !== 'sq' && arm(b, u) !== 'art' && u.mp >= .5;
/** Men a battery can expect to hit when a charges it from the given cell. Limbered and routed guns are helpless. */
export function closingFire(b, d, a, from = a.i) {
  if (!steady(d) || arm(b, d) !== 'art' || d.f !== 'unl') return 0;
  return d.g * BATTERY.closing * (flankOf(b, d, from) ? BATTERY.closingFlank : 1) * qf(b, d) * cf(d) * (arm(b, a) === 'cav' ? BATTERY.closingCav : 1) * diff(b, d.side);
}
export function assault(b, a, d) {
  if (!canCharge(b, a) || !alive(d) || BG.dist(a.i, d.i) !== 1) return [];
  const ev = [], from = a.i, at = d.i, cav = arm(b, a) === 'cav', da = arm(b, d), fl = flankOf(b, d, a.i); face(b, a, d.i); a.acted = true; a.mp = 0;
  const rec = { e: 'melee', u: a.id, t: d.id, from, at, a: 0, d: 0, res: '' }; ev.push(rec);
  if (!cav && da === 'cav' && d.st === 'ok') { // horsemen simply trot out of reach
    const r = retreat(b, d, a.i, 2, ev); if (!r.stuck) { shake(b, d, 4, ev); rec.res = 'evade'; rec.dp = r.path; follow(b, a, at, rec); return ev; }
  }
  if (cav && da === 'inf' && d.st === 'ok' && d.f !== 'sq' && b.cover[d.i] === '.') {
    let p = .22 + .055 * b.types[d.t].q + d.c / 100 * .28 - (fl ? .25 : 0) - (b.hour < b.fogUntil ? .2 : 0) - (d.f === 'line' ? .06 : 0);
    for (let k = 0; k < 6; k++) { const j = BG.nb(d.i, k), u = j >= 0 && unitAt(b, j); if (u && u.side === a.side && arm(b, u) === 'inf' && steady(u)) p -= .2; }
    if (chance(b, p)) { d.f = 'sq'; rec.square = 'formed'; } else rec.square = 'failed';
  }
  if (da === 'art') { const e = closingFire(b, d, a, from); if (e) rec.a += rec.canister = hit(b, a, e * between(b, .6, 1.4), ev, BATTERY.closingShock); }
  else if (steady(d) && (!fl || d.f === 'sq')) { // closing volley
    let e = da === 'inf' ? d.m * FORM[d.f].fire * (b.rain ? .3 : 1) * .7 : 0;
    e *= qf(b, d) * cf(d) * (cav ? .75 : 1) * diff(b, d.side); if (e) rec.a += hit(b, a, e * between(b, .6, 1.4), ev, .8);
  }
  if (a.st !== 'ok') { rec.res = 'stopped'; check(b); return ev; }
  const r = odds(b, a, d) * between(b, .8, 1.22), arA = has(b, a, 'armour') ? .7 : 1, arD = has(b, d, 'armour') ? .7 : 1; rec.r = r;
  if (r >= 1.3) {
    const big = r >= 2;
    if (da === 'art') { b.loss[d.side] += d.m; rec.d += d.m; b.guns[d.side] += d.g; rec.guns = d.g; d.m = 0; d.g = 0; d.st = 'gone'; rec.res = 'guns'; }
    else {
      rec.d += hit(b, d, d.m * (big ? .13 : .07) * arD * between(b, .7, 1.3), ev, .5); shake(b, d, big ? 48 : 24, ev);
      if (alive(d)) { if (d.f === 'sq') d.f = 'col'; const q = retreat(b, d, from, big ? 3 : 1, ev); rec.dp = q.path; if (q.stuck) { const p = Math.round(d.m * .55); d.m -= p; b.loss[d.side] += p; b.pris[d.side] += p; rec.pris = p; shake(b, d, 40, ev); if (d.i === at && d.m < d.m0 * .3) d.st = 'gone'; } }
      rec.res = big ? 'broken' : 'pushed';
    }
    rec.a += hit(b, a, a.m * (big ? .015 : .035) * arA, ev, .7); follow(b, a, at, rec);
  } else if (r >= .8) { rec.res = 'stand'; rec.a += hit(b, a, a.m * .045 * arA, ev, .9); rec.d += hit(b, d, d.m * .045 * arD, ev, .9); shake(b, a, 6, ev); shake(b, d, 5, ev); }
  else { const bad = r < .5; rec.res = bad ? 'shattered' : 'repulsed'; rec.a += hit(b, a, a.m * (bad ? .09 : .055) * arA, ev, .7); rec.d += hit(b, d, d.m * .015, ev, .5); shake(b, a, bad ? 26 : 13, ev); if (alive(a)) rec.ap = retreat(b, a, at, cav ? 2 : 1, ev).path; }
  if (cav && alive(a)) shake(b, a, has(b, a, 'impetuous') ? 15 : 10, ev);
  check(b); return ev;
}
function follow(b, a, at, rec) { if (alive(a) && !unitAt(b, at) && a.st === 'ok' && !(b.river[at] === 2 && !b.bridge[at])) { a.i = at; rec.adv = 1; capture(b, a); } }

// ---- turn structure -----------------------------------------------------
export function strength(b, side, all = true) {
  let s = 0; for (const u of b.units) if (u.side === side && (alive(u) || (all && u.st === 'wait'))) s += worth(b, u) * (u.st === 'rout' ? .2 : u.st === 'shk' ? .55 : 1); return s;
}
export const worth = (b, u) => { const a = arm(b, u); return (a === 'inf' ? u.m : a === 'cav' ? u.m * 1.6 : u.g * 110) * qf(b, u); };
export function morale(b, side) { // 100 fresh .. 0 broken
  const now = strength(b, side), start = b.start0[side] || 1, thr = b.break[side]; return clamp(Math.round(100 * (1 - (1 - now / start) / thr)), 0, 100);
}
function check(b) {
  if (b.over) return; for (const s of [b.def, b.att]) if (morale(b, s) <= 0 || !b.units.some(u => u.side === s && (alive(u) || u.st === 'wait'))) return finish(b, other(b, s), 'broken');
}
export function finish(b, winner, how) { b.over = { winner, how, hour: b.hour }; }
export function withdraw(b, side) { finish(b, other(b, side), 'withdrew'); }

export function startTurn(b) { // for b.turn
  const ev = [], side = b.turn;
  for (const u of b.units) {
    if (u.side !== side) continue;
    if (u.st === 'wait' && u.arr <= b.hour) enter(b, u, ev);
    if (!alive(u)) continue;
    if (u.st === 'rout') {
      const foe = Math.min(99, ...b.units.filter(e => e.side !== side && steady(e)).map(e => BG.dist(e.i, u.i)));
      if (foe > 2 && chance(b, .16 + .07 * b.types[u.t].q)) { u.st = 'shk'; u.c = B.shaken - 4; ev.push({ e: 'rally', u: u.id }); }
      else { const path = [u.i]; for (let s = 0; s < 3; s++) { let best = -1, bs = edgeDist(b, side, u.i); if (bs <= .6) { u.st = 'off'; ev.push({ e: 'off', u: u.id }); break; } for (let k = 0; k < 6; k++) { const j = BG.nb(u.i, k); if (j >= 0 && !unitAt(b, j) && !(b.river[j] === 2 && !b.bridge[j])) { const d = edgeDist(b, side, j); if (d < bs) { bs = d; best = j; } } } if (best < 0) { if (bs < 2) u.st = 'off'; break; } u.i = best; path.push(best); } if (path.length > 1) ev.push({ e: 'move', u: u.id, path, flee: 1 }); }
    } else if (!u.hit) {
      let near = false; for (let k = 0; k < 6; k++) { const j = BG.nb(u.i, k), e = j >= 0 && unitAt(b, j); if (e && e.side !== side && steady(e)) near = true; }
      if (!near) { u.c = Math.min(u.cap, u.c + B.recover); if (u.c >= B.shaken + 5) u.st = 'ok'; }
    }
    u.hit = 0; u.acted = false; u.moved = 0; u.mp = maxMp(b, u); capture(b, u);
  }
  check(b); return ev;
}
export function enter(b, u, ev) {
  const occ = occupancy(b), v = u.from; let best = -1, bs = 1e9;
  for (let i = 0; i < BG.n; i++) {
    const c = BG.col(i), r = BG.row(i); if (c > 1 && r > 1 && c < B.w - 2 && r < B.h - 2) continue;
    if (occ.has(i) || (b.river[i] === 2 && !b.bridge[i]) || zocOf(b, occ, i, u.side)) continue; const [x, y] = BG.xy(i), s = Math.hypot(x - 21 - v[0] * 21, (y - 15.5 - v[1] * 15) * 1.2); if (s < bs) { bs = s; best = i; }
  }
  if (best < 0) { u.arr = b.hour + 1; return; }
  u.i = best; u.st = u.c < B.shaken ? 'shk' : 'ok'; u.d = BG.dirTo(best, BG.at(12, 10)); ev.push({ e: 'arrive', u: u.id });
}
export function endTurn(b) {
  if (b.over) return []; for (const u of b.units) if (u.side === b.turn) { if (u.st === 'ok' && u.f !== 'sq') autoFace(b, u); u.mp = 0; }
  if (b.turn === b.att) b.turn = b.def; else { b.turn = b.att; b.hour++; if (b.hour >= b.dusk) { dusk(b); return []; } }
  return startTurn(b);
}
function autoFace(b, u) { // turn towards the nearest enemy if nothing stands to the front
  let best = null, bd = 5, front = false; for (const e of b.units) if (e.side !== u.side && steady(e)) { const d = BG.dist(u.i, e.i); if (d === 1 && !flankOf(b, u, e.i)) front = true; if (d < bd) { bd = d; best = e; } } if (best && !front) face(b, u, best.i);
}
function dusk(b) {
  const pts = s => b.obj.reduce((t, o) => t + (o.owner === s ? o.v : 0), 0), a = pts(b.att), d = pts(b.def); finish(b, a > d ? b.att : b.def, 'dusk');
}
/** Before the first shot, troops that arrive in battle order may be moved up to three hexes and formed freely. */
export function deployCells(b, u) { const out = new Set(); if (b.phase !== 'deploy' || !u.ready || !alive(u)) return out; u.at0 ??= u.i; for (const j of BG.within(u.at0, 3)) { const o = unitAt(b, j); if (b.river[j] || o && (o.side !== u.side || !o.ready) || b.units.some(e => alive(e) && e.side !== u.side && BG.dist(e.i, j) < 4)) continue; out.add(j); } return out; }
export function deployTo(b, u, to) { if (!deployCells(b, u).has(to)) return false; const o = unitAt(b, to); if (o && o !== u) { o.at0 ??= o.i; if (!deployCells(b, o).has(u.i)) return false; o.i = u.i; } u.i = to; return true; }
export function deployForm(b, u, f) { if (b.phase !== 'deploy' || !u.ready) return false; u.f = f; u.mp = maxMp(b, u); return true; }
export function dismiss(b, id, st = 'off') { const u = b.units.find(x => x.id === id); if (u) u.st = st; }
export { opp };
