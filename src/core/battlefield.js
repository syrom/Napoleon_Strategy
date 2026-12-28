// Turns a campaign hex into a 24 x 20 battlefield: cut from the module's fine grid, or generated from its terrain code.
import { Grid } from './hex.js';
import { rand } from './rng.js';
import { BG, los, maxMp } from './battle.js';
import { BATTLE as B, ARM_FORMS, skill } from './rules.js';

export async function unpackFine(fine) { // base64 + deflate -> two byte layers
  const bin = Uint8Array.from(atob(fine.data), c => c.charCodeAt(0));
  const buf = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const n = fine.cols * fine.rows; if (buf.length !== n * 2) throw new Error('Battlefield grid has the wrong size');
  fine.a = buf.subarray(0, n); fine.r = buf.subarray(n); fine.byCell = new Map(fine.villages.map(v => [v[0], v]));
}

export function buildField(camp, hex, seed) {
  const m = camp.map, G = m.grid, f = { lvl: [], cover: [], river: [], bridge: [], names: [] }, s = { rng: (seed ^ (hex * 7919)) | 0 };
  const town = m.towns.find(t => t.hex === hex);
  if (m.fine?.a) {
    const F = m.fine, sc = m.hexKm / Math.sqrt(3), fs = F.hexKm / Math.sqrt(3), [x, y] = G.xy(hex);
    let r0 = Math.round((y * sc / fs - 1) / 1.5) - 10, c0 = Math.round(x * sc / F.hexKm - .5) - 12;
    if (town) { const v = F.villages.find(v => v[1].startsWith(town.name.slice(0, 5)) && Math.hypot(((v[0] / F.cols) | 0) - r0 - 10, v[0] % F.cols - c0 - 12) < 14); if (v) { r0 = Math.round(r0 * .2 + (((v[0] / F.cols) | 0) - 10) * .8); c0 = Math.round(c0 * .2 + (v[0] % F.cols - 12) * .8); } } // centre the field on the town itself
    r0 -= r0 & 1;
    r0 = Math.max(0, Math.min(F.rows - B.h, r0)); r0 -= r0 & 1; c0 = Math.max(0, Math.min(F.cols - B.w, c0)); f.origin = [c0, r0];
    for (let r = 0; r < B.h; r++) for (let c = 0; c < B.w; c++) {
      const j = (r0 + r) * F.cols + c0 + c, v = F.a[j]; f.lvl.push(v & 63); f.cover.push(v & 64 ? 'w' : '.'); f.river.push(F.r[j]); f.bridge.push(false);
      const p = F.byCell.get(j); if (p) f.names.push({ i: BG.at(c, r), name: p[1], rank: p[2] });
    }
  } else procedural(f, m, hex, s, town);
  if (town && !f.names.some(n => n.name.startsWith(town.name.slice(0, 4)))) f.names.push({ i: BG.at(12, 10), name: town.name, rank: town.size });
  for (const n of f.names) for (const i of BG.within(n.i, n.rank === 3 ? 2 : n.rank === 2 ? 1 : 0)) if (!f.river[i]) f.cover[i] = town?.fort && n.name.startsWith(town.name.slice(0, 4)) ? 'f' : 'v';
  if (town?.fort) { const n = f.names.find(n => n.name.startsWith(town.name.slice(0, 4))); for (const i of BG.within(n.i, 2)) if (!f.river[i]) f.cover[i] = 'f'; }
  // bridges: beside villages, at towns, and never fewer than two over a large river
  const wet = f.river.map((v, i) => v ? i : -1).filter(i => i >= 0), big = wet.filter(i => f.river[i] === 2);
  for (const n of f.names) { let best = -1, bd = n.rank > 1 ? 4 : 2; for (const i of wet) { const d = BG.dist(i, n.i); if (d < bd && !BG.neighbors(i).some(j => f.bridge[j])) { bd = d; best = i; } } if (best >= 0) f.bridge[best] = true; }
  for (const q of [.3, .7]) if (big.length > 6 && !big.some((i, k) => f.bridge[i] && Math.abs(k / big.length - q) < .3)) f.bridge[big[(big.length * q) | 0]] = true;
  // three objectives: the central place, the commanding height, a second place
  const mid = BG.at(12, 10), rank = f.names.filter(n => BG.col(n.i) > 2 && BG.col(n.i) < 21 && BG.row(n.i) > 2 && BG.row(n.i) < 17).sort((a, b) => BG.dist(a.i, mid) - a.rank * 2 - BG.dist(b.i, mid) + b.rank * 2);
  f.obj = []; const add = (i, name, v) => { if (!f.obj.some(o => BG.dist(o.i, i) < 4)) f.obj.push({ i, name, v, owner: null }); };
  add(rank[0]?.i ?? mid, rank[0]?.name ?? 'Crossroads', 2);
  let hi = mid, hs = -1; for (const i of BG.within(mid, 7)) if (!f.river[i] && BG.row(i) > 2 && BG.row(i) < 17) { const near = BG.within(i, 3); const sc = f.lvl[i] * 2 - near.reduce((t, j) => t + f.lvl[j], 0) / near.length - BG.dist(i, mid) * .3 - (f.cover[i] === 'w' ? 1.5 : 0); if (sc > hs) { hs = sc; hi = i; } }
  add(hi, 'Height ' + (f.lvl[hi] * 20) + ' m', 2); for (const n of rank.slice(1)) if (f.obj.length < 4) add(n.i, n.name, 1);
  if (f.obj.length < 3) for (const i of [BG.at(6, 9), BG.at(18, 11)]) if (f.obj.length < 3 && !f.river[i]) add(i, 'Farm', 1);
  return f;
}
function procedural(f, m, hex, s, town) {
  const t = m.terrain[hex], amp = { p: 1.6, h: 5, w: 2.5, k: 6, m: 11 }[t], wood = { p: .1, h: .16, w: .5, k: .48, m: .4 }[t];
  const bump = Array.from({ length: 9 }, () => [rand(s) * 42, rand(s) * 31, 4 + rand(s) * 8, rand(s) * 2 - .8]), trees = Array.from({ length: 14 }, () => [rand(s) * 42, rand(s) * 31, 2 + rand(s) * 4]);
  for (let i = 0; i < BG.n; i++) {
    const [x, y] = BG.xy(i); let h = 0; for (const b of bump) h += b[3] * Math.exp(-((x - b[0]) ** 2 + (y - b[1]) ** 2) / (2 * b[2] ** 2));
    f.lvl.push(Math.max(0, Math.round(6 + h * amp))); let w = 0; for (const b of trees) w = Math.max(w, 1 - Math.hypot(x - b[0], y - b[1]) / b[2]); f.cover.push(w > 1 - wood * 1.5 ? 'w' : '.'); f.river.push(0); f.bridge.push(false);
  }
  const sides = []; for (let k = 0; k < 6; k++) { const v = m.river(hex, k); if (v) sides.push([k, v]); }
  for (const [k, v] of sides) { // a river on this side of the hex runs along that edge of the field
    const a = (k * 60 - 60) * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a), at = Math.abs(nx) * 15 + Math.abs(ny) * 9; let w = rand(s) * 6;
    for (let i = 0; i < BG.n; i++) { const [x, y] = BG.xy(i), d = (x - 21) * nx + (y - 15.5) * ny, l = (x - 21) * -ny + (y - 15.5) * nx; if (Math.abs(d - at - Math.sin(l / 5 + w)) < .87) { f.river[i] = Math.min(2, v); f.cover[i] = '.'; } }
  }
  const N = ['Oberndorf', 'Mühlhof', 'Kirchau', 'Lindenau', 'Steinbach', 'Rosenthal', 'Neuhof', 'Ellern']; let k = hex % 5;
  for (let j = 0; j < 5; j++) { const i = BG.at(3 + ((rand(s) * 18) | 0), 3 + ((rand(s) * 14) | 0)); if (!f.river[i] && !f.names.some(n => BG.dist(n.i, i) < 5) && !(town && BG.dist(i, BG.at(12, 10)) < 5)) { f.names.push({ i, name: N[(k++) % N.length], rank: 1 }); f.cover[i] = '.'; } }
}

const DIRV = k => { const a = (k * 60 - 60) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
/** groups: [{uid, side, dir (0-5, map side it comes from) , arr, order, cap, els:[{t,n,m,g,c}]}] */
export function makeBattle({ camp, hex, att, def, groups, hour, dusk, fogUntil = 0, rain = false, fort = 0, seed = 1, human = null, level = 'normal' }) {
  const f = buildField(camp, hex, seed), types = camp.troopTypes; const first = groups.find(g => g.side === att), v = DIRV(first.dir);
  const b = { hex, att, def, types, ...f, hour, start: hour, dusk, fogUntil, rain, fort, rng: seed | 0, human, level, edge: { [att]: skill(camp.factions[att], level).combat, [def]: skill(camp.factions[def], level).combat }, turn: att, units: [], loss: { [att]: 0, [def]: 0 }, pris: { [att]: 0, [def]: 0 }, guns: { [att]: 0, [def]: 0 }, home: { [att]: v, [def]: [-v[0], -v[1]] }, break: {}, start0: {}, over: null, phase: 'deploy' };
  for (const o of b.obj) o.owner = def; let id = 1;
  for (const g of groups) g.els.forEach((e, k) => {
    if (e.m <= 0) return; const a = types[e.t].arm, late = g.order === 'M' && g.side === def ? (k / g.els.length * 3) | 0 : g.order === 'M' ? (k / g.els.length * 4) | 0 : 0, ar = a === 'cav' ? 0 : late;
    b.units.push({ id: id++, uid: g.uid, ei: e.ei ?? k, side: g.side, t: e.t, n: e.n, m: e.m, m0: e.m, g: e.g || 0, g0: e.g || 0, c: Math.min(e.c ?? 100, g.cap ?? 100), cap: g.cap ?? 100, f: a === 'inf' ? 'col' : a === 'cav' ? 'ccol' : 'lim', i: -1, d: 0, mp: 0, acted: false, moved: 0, hit: 0, st: 'wait', arr: g.arr + ar, from: g.dir == null ? [-v[0], -v[1]] : DIRV(g.dir), ready: g.order === 'B' });
  });
  for (const s of [att, def]) { deploy(b, s, v); b.start0[s] = b.units.reduce((t, u) => t + (u.side === s ? (types[u.t].arm === 'inf' ? u.m : types[u.t].arm === 'cav' ? u.m * 1.6 : u.g * 110) * (.62 + .076 * types[u.t].q) : 0), 0); b.break[s] = camp.factions[s].breakPoint; }
  return b;
}
function deploy(b, side, v) {
  const now = b.units.filter(u => u.side === side && u.arr <= b.start), atk = side === b.att, used = new Set(); if (!now.length) { const u = b.units.filter(u => u.side === side).sort((a, b) => a.arr - b.arr)[0]; if (u) { u.arr = b.start; now.push(u); } }
  const ids = [...new Set(now.map(u => u.uid))], mass = id => now.reduce((t, u) => t + (u.uid === id ? 1 : 0), 0), total = now.length; let acc = 0;
  const E = w => Math.abs(w[0]) * 20 + Math.abs(w[1]) * 14.5;
  for (const id of ids) {
    const us = now.filter(u => u.uid === id).sort((x, y) => rk(b, x) - rk(b, y)), w = atk ? us[0].from : v, e = E(w), lat = [-w[1], w[0]], span = atk ? 26 : 30;
    const ctr = ((acc + mass(id) / 2) / total - .5) * span; acc += mass(id);
    for (const u of us) {
      const a = b.types[u.t].arm; let best = -1, bs = -1e9; const want = atk ? (a === 'inf' ? .74 : a === 'art' ? .8 : .9) * e : (a === 'inf' ? .06 : a === 'art' ? -.02 : -.24) * e;
      for (let i = 0; i < BG.n; i++) {
        if (used.has(i) || b.river[i]) continue; const [x, y] = BG.xy(i), X = x - 21, Y = y - 15.5, d = X * w[0] + Y * w[1], l = X * lat[0] + Y * lat[1]; if (atk && d < .66 * e) continue; if (!atk && d > .34 * e) continue;
        let s = -Math.abs(d - want) * (atk ? 1 : .55) - Math.abs(l - ctr) * .45; if (!atk) { s += b.lvl[i] * .35; if (a === 'inf' && (b.cover[i] === 'v' || b.cover[i] === 'f')) s += 4 + (b.cover[i] === 'f' ? 5 : 0); if (a === 'art') s += (b.cover[i] === '.' ? 1.5 : -3) + b.lvl[i] * .3; } if (a !== 'inf' && b.cover[i] === 'w') s -= 4; if (s > bs) { bs = s; best = i; }
      }
      if (best < 0) { u.arr = b.start + 1; continue; } used.add(best); u.i = best; u.st = u.c < B.shaken ? 'shk' : 'ok'; u.d = BG.dirTo(best, BG.pick(21 + w[0] * (atk ? -20 : 20) , 15.5 + w[1] * (atk ? -14 : 14)) < 0 ? BG.at(12, 10) : BG.pick(21 + w[0] * (atk ? -20 : 20), 15.5 + w[1] * (atk ? -14 : 14)));
      if (u.ready || !atk && a !== 'inf') { if (a === 'inf') u.f = atk ? 'att' : b.types[u.t].traits.includes('elan') ? 'att' : 'line'; if (a === 'inf' && !atk) u.f = 'line'; if (a === 'cav') u.f = 'chg'; if (a === 'art' && !atk) u.f = 'unl'; }
      u.mp = maxMp(b, u);
    }
  }
}
const rk = (b, u) => ({ inf: 0, art: 1, cav: 2 })[b.types[u.t].arm];
export { los, ARM_FORMS, DIRV };
