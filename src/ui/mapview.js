// Draws the campaign map and turns clicks into selections. World units are kilometres.
import { corner, flag, hexPath, label, pill, SANS, SERIF, smooth, sprite, star, tween, clock, clamp } from './canvas.js';
import { paint, houses } from './terrain.js';
import * as C from '../core/campaign.js';
import { CAMP, RIVER, TERRAIN } from '../core/rules.js';
import { supplyLine, forts } from '../core/supply.js';

const INK = '#2a2117', short = n => n >= 9950 ? Math.round(n / 1000) + 'k' : n >= 950 ? (n / 1000).toFixed(1) + 'k' : String(Math.round(n / 50) * 50);
export { short };
export class MapView {
  constructor(app) {
    this.app = app; const m = app.camp.map, G = this.G = m.grid; this.s = m.hexKm / Math.sqrt(3); this.W = (G.cols + .5) * m.hexKm; this.H = (G.rows * 1.5 + .5) * this.s; this.hov = -1; this.move = null; this.t0 = 0;
    if (m.backdrop) { const im = new Image(); im.onload = () => { this.bg = im; clock.dirty = true; }; im.src = m.backdrop; }
    else { const L = { p: 0, w: .6, h: 3, k: 3.4, m: 8 }; let n = 7; const lvl = [...m.terrain].map(t => { n = (n * 16807) % 2147483647; return L[t] * (.8 + (n % 100) / 250); }); this.bg = paint({ grid: G, lvl, wood: [...m.terrain].map(t => t === 'w' || t === 'k'), P: Math.min(84, 2600 / G.cols / 1.73), seed: 11 }); }
    this.gridPath = new Path2D(); for (let i = 0; i < G.n; i++) { const [x, y] = this.xy(i); hexPath(this.gridPath, x, y, this.s); }
    this.rivers = m.rivers?.length ? m.rivers : chain(this, m); this.roads = this.roadPath(m);
  }
  xy(i) { const [x, y] = this.G.xy(i); return [x * this.s, y * this.s]; }
  at(x, y) { return this.G.pick(x / this.s, y / this.s); }
  roadPath(m) { // bends are rounded wherever a road simply passes through a hex
    const at = new Map(), p = new Path2D(), mid = (a, b) => { const x = this.xy(a), y = this.xy(b); return [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2]; }; for (const [a, b] of m.roads) { push(at, a, b); push(at, b, a); }
    for (const [h, L] of at) { const c = this.xy(h); if (L.length === 2) { p.moveTo(...mid(h, L[0])); p.quadraticCurveTo(...c, ...mid(h, L[1])); } else for (const j of L) { p.moveTo(...c); p.lineTo(...mid(h, j)); } } return p;
  }
  hexes(set, inset = 1) { const p = new Path2D(); for (const i of set) { const [x, y] = this.xy(i); hexPath(p, x, y, this.s * inset); } return p; }

  // ---- input
  hover(x, y, p) { const i = x == null ? -1 : this.at(x, y); this.pt = p; if (i !== this.hov) { this.hov = i; clock.dirty = true; } this.app.tip(i >= 0 && p ? this.app.mapTip(i) : '', p); }
  tap(x, y) { const i = this.at(x, y); if (i >= 0) this.app.tapHex(i); }
  alt() { this.app.clearSel(); }

  // ---- drawing
  draw(g, cam, now) {
    const { app } = this, { camp, s, ov } = app, m = camp.map, G = this.G, z = cam.z, hexPx = m.hexKm * z, px = 1 / z; cam.apply(g); g.fillStyle = '#e4d5ae'; g.fillRect(0, 0, this.W, this.H); if (this.bg) { g.imageSmoothingQuality = 'high'; g.drawImage(this.bg, 0, 0, this.W, this.H); }
    g.lineJoin = g.lineCap = 'round';
    // rivers
    for (const [w, col] of [[1.9, 'rgba(48,74,92,.95)'], [1, '#93b3bd']]) for (const r of this.rivers) { const b = r.class === 3 ? 1.5 : r.class === 2 ? .85 : .34; g.lineWidth = Math.max(b * (w > 1 ? 1.35 : .85), (w > 1 ? r.class * 1.1 + .6 : r.class * .8) * px); g.strokeStyle = col; g.beginPath(); smooth(g, r.pts); g.stroke(); }
    // roads and bridges
    for (const [w, col] of [[.62, 'rgba(74,48,24,.78)'], [.34, '#f1e3b8']]) { g.strokeStyle = col; g.lineWidth = Math.max(w, (w > .5 ? 2.4 : 1.1) * px); g.stroke(this.roads); }
    for (const [a, b] of m.bridges) this.bridge(g, a, b, s.blown[C.key(a, b)], px);
    if (ov.grid && hexPx > 13) { g.strokeStyle = 'rgba(52,38,20,.3)'; g.lineWidth = .8 * px; g.stroke(this.gridPath); }
    // unseen country is veiled
    if (app.seen) { const p = new Path2D(); for (let i = 0; i < G.n; i++) if (!app.seen.has(i)) { const [x, y] = this.xy(i); hexPath(p, x, y, this.s * 1.02); } g.fillStyle = ov.recon ? 'rgba(58,52,44,.46)' : 'rgba(76,66,50,.2)'; g.fill(p); if (ov.recon) this.edge(g, app.seen, '#1f5d64', 2 * px, [5 * px, 4 * px]); }
    if (ov.supply && app.sup) this.supply(g, px, now);
    // possible marches
    if (app.R && !app.busy) {
      const ok = [], hard = [], full = []; for (const [i, r] of app.R) if (r.p >= 0 || r.multi) (r.full ? full : r.forced ? hard : ok).push(i); g.fillStyle = 'rgba(255,240,170,.42)'; g.fill(this.hexes(ok, .95)); g.fillStyle = 'rgba(214,122,42,.36)'; g.fill(this.hexes(hard, .95)); g.fillStyle = 'rgba(60,50,40,.28)'; g.fill(this.hexes(full, .95)); this.edge(g, new Set([...ok, ...hard]), '#8b5a14', 1.6 * px);
      const t = app.R.get(this.hov); if (t && t.path?.length > 1) { const P = t.path.map(i => this.xy(i)); for (const [w, c] of [[5.5, 'rgba(255,246,214,.9)'], [3, t.full ? '#777' : t.forced ? '#b3541e' : '#24407c']]) { g.strokeStyle = c; g.lineWidth = w * px; g.beginPath(); g.moveTo(...P[0]); for (const p of P) g.lineTo(...p); g.stroke(); } }
    }
    if (app.mode === 'spy' && this.hov >= 0) { g.fillStyle = 'rgba(31,93,100,.25)'; g.fill(this.hexes(G.within(this.hov, 3))); }
    cam.screen(g); this.towns(g, cam, hexPx); if (hexPx > 22) for (const r of this.rivers) if (r.name && r.class > 1) { const n = r.pts.length, k = (n * .5) | 0, [x, y] = cam.toS(...r.pts[k]); label(g, r.name, x + 14, y, { font: `italic ${clamp(hexPx * .28, 12, 19)}px ${SERIF}`, fill: '#2d5468', align: 'left' }); }
    // armies
    const occ = new Map(), moving = this.move; for (const u of s.units) { if (!C.live(u) || moving?.ids.has(u.id)) continue; if (u.side === s.human || app.reveal) push(occ, u.hex, u); }
    const foe = new Map(); if (!app.reveal) for (const [id, k] of Object.entries(s.intel[s.human])) if (!moving?.ids.has(id)) push(foe, k.hex, { id, ...k, u: C.unit(s, id) });
    if (this.hov >= 0 && hexPx > 20) { const [x, y] = cam.toS(...this.xy(this.hov)); g.beginPath(); hexPath(g, x, y, this.s * z * .97); g.strokeStyle = 'rgba(42,33,23,.75)'; g.lineWidth = 1.6; g.stroke(); }
    if (app.selHex >= 0) { const [x, y] = cam.toS(...this.xy(app.selHex)); g.beginPath(); hexPath(g, x, y, this.s * z * .95); g.strokeStyle = '#fff3c4'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#a8321e'; g.lineWidth = 2.5; g.stroke(); }
    const list = [...[...occ].map(([h, us]) => ({ h, us })), ...[...foe].map(([h, is]) => ({ h, is }))].sort((a, b) => a.h - b.h);
    for (const o of list) { const [x, y] = cam.toS(...this.xy(o.h)); if (x < -60 || y < -60 || x > cam.w + 60 || y > cam.h + 90) continue; const both = occ.has(o.h) && foe.has(o.h) ? (o.us ? -1 : 1) * hexPx * .2 : 0; o.us ? this.stack(g, x + both, y, hexPx, this.comp(o.us), app.attackable?.has(o.h)) : this.sight(g, x + both, y, hexPx, o.is, app.attackable?.has(o.h)); }
    this.names(g, cam, hexPx, new Set([...occ.keys(), ...foe.keys()]));
    if (moving) { const [x, y] = cam.toS(moving.x, moving.y); this.stack(g, x, y, Math.max(hexPx, 24), moving.comp, false, moving.dir); }
    if (app.mark != null) { const [x, y] = cam.toS(...this.xy(app.mark)), r = this.s * z * (1 + .16 * Math.sin(now / 260)); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#a8321e'; g.lineWidth = 4; g.stroke(); clock.dirty = true; }
  }
  edge(g, set, col, w, dash = []) { const p = new Path2D(); for (const i of set) { const [x, y] = this.xy(i); for (let k = 0; k < 6; k++) { const j = this.G.nb(i, k); if (j >= 0 && set.has(j)) continue; const a = corner(x, y, this.s, k), b = corner(x, y, this.s, k + 1); p.moveTo(...a); p.lineTo(...b); } } g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.stroke(p); g.setLineDash([]); }
  bridge(g, a, b, blown, px) {
    const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b), x = (x1 + x2) / 2, y = (y1 + y2) / 2, t = Math.atan2(y2 - y1, x2 - x1), L = Math.max(1.05, 5 * px), w = Math.max(.42, 2.4 * px); g.save(); g.translate(x, y); g.rotate(t);
    if (blown) { g.strokeStyle = '#a8231a'; g.lineWidth = Math.max(.35, 2.2 * px); g.beginPath(); g.moveTo(-w * 1.6, -w * 1.6); g.lineTo(w * 1.6, w * 1.6); g.moveTo(w * 1.6, -w * 1.6); g.lineTo(-w * 1.6, w * 1.6); g.stroke(); }
    else { g.fillStyle = '#f3e7c2'; g.fillRect(-L, -w, L * 2, w * 2); g.strokeStyle = INK; g.lineWidth = Math.max(.16, 1.1 * px); g.beginPath(); g.moveTo(-L - w * .4, -w * 1.5); g.lineTo(-L, -w); g.lineTo(L, -w); g.lineTo(L + w * .4, -w * 1.5); g.moveTo(-L - w * .4, w * 1.5); g.lineTo(-L, w); g.lineTo(L, w); g.lineTo(L + w * .4, w * 1.5); g.stroke(); } g.restore();
  }
  supply(g, px, now) { // wagon routes, magazines, and what closes the roads
    const { app } = this, { camp, s, sup } = app, own = s.units.filter(u => u.side === s.human && C.live(u)); g.fillStyle = 'rgba(72,124,60,.17)'; g.fill(this.hexes(sup.keys())); this.edge(g, sup, '#4a7a3a', 1.6 * px);
    if (sup.cut.length) { g.fillStyle = 'rgba(176,42,26,.3)'; g.fill(this.hexes(new Set(sup.cut), .97)); }
    const use = new Map(); for (const u of own) { const P = supplyLine(sup, u.hex); for (let i = 1; i < P.length; i++) use.set(P[i - 1] + ',' + P[i], (use.get(P[i - 1] + ',' + P[i]) || 0) + C.men(u)); }
    for (const pass of [0, 1]) for (const [k, n] of use) { const [a, b] = k.split(',').map(Number), A = this.xy(a), B = this.xy(b), w = Math.min(7, 2.4 + n / 16000); g.beginPath(); g.moveTo(...B); g.lineTo(...A); if (pass) { g.setLineDash([7 * px, 6 * px]); g.lineDashOffset = -now / 45 * px; g.strokeStyle = '#fff2c0'; g.lineWidth = w * .5 * px; } else { g.setLineDash([]); g.strokeStyle = '#7a4a12'; g.lineWidth = (w + 1.6) * px; } g.stroke(); } g.setLineDash([]); if (use.size) clock.dirty = true;
    for (const f of forts(camp, s, s.human)) { const set = new Set([f.hex, ...f.zone]); if (!f.masked) { g.save(); g.clip(this.hexes(set)); g.strokeStyle = 'rgba(168,35,26,.5)'; g.lineWidth = 1.4 * px; const [x, y] = this.xy(f.hex), r = this.s * 3; g.beginPath(); for (let q = -r * 2; q < r * 2; q += this.s * .32) { g.moveTo(x + q, y - r); g.lineTo(x + q + r, y + r); } g.stroke(); g.restore(); } this.edge(g, set, f.masked ? '#3f7a35' : '#a8231a', 3 * px, f.masked ? [6 * px, 4 * px] : []); }
    for (const c of sup.sources) { const [x, y] = this.xy(c.hex); g.beginPath(); g.arc(x, y, this.s * .82, 0, 7); g.strokeStyle = '#2f6a26'; g.lineWidth = (c.main ? 4 : 2.4) * px; g.stroke(); }
    for (const u of own) if (!sup.has(u.hex)) { const [x, y] = this.xy(u.hex); g.beginPath(); hexPath(g, x, y, this.s * .9); g.setLineDash([4 * px, 4 * px]); g.strokeStyle = '#b02a1a'; g.lineWidth = 3 * px; g.stroke(); g.setLineDash([]); }
  }
  towns(g, cam, hexPx) {
    const { app } = this, { camp, s, ov } = app; for (const t of camp.map.towns) {
      const [x, y] = cam.toS(...this.xy(t.hex)); if (x < -80 || y < -40 || x > cam.w + 80 || y > cam.h + 40) continue; const F = camp.factions[s.towns[t.id].owner], big = t.size, u = clamp(hexPx * .5, 7, 34);
      if (t.fort) { g.beginPath(); star(g, x, y, u * (.75 + .06 * t.fort), 6, .66); g.fillStyle = '#d9c79a'; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, u * .06); g.stroke(); g.beginPath(); star(g, x, y, u * (.55 + .04 * t.fort), 6, .7); g.stroke(); }
      if (hexPx > 15 || big > 1) { if (hexPx > 24) houses(g, x, y, u * (big === 3 ? 1 : big === 2 ? .8 : .58), big === 3 ? 10 : big === 2 ? 6 : 3, t.hex); else { g.beginPath(); g.arc(x, y, 1.6 + big * 1.1, 0, 7); g.fillStyle = F.color; g.fill(); g.strokeStyle = '#f7ecca'; g.lineWidth = 1; g.stroke(); } }
      if (hexPx > 24 && (t.vp > 1 || t.fort || t.depot)) flag(g, x + u * .5, y - u * .28, u * .72, F.color, F.light);
      if (t.depot && hexPx > 24 && s.towns[t.id].owner === t.owner || s.depots.some(d => d.hex === t.hex)) this.wagon(g, x - u * .78, y - u * .3, u * .42);
      if (ov.goals && t.vp > 0) { pill(g, x + u * .1, y - u * .95, 14 + String(t.vp).length * 7, 18, 9); g.fillStyle = F.color; g.fill(); g.strokeStyle = '#f3e3b4'; g.lineWidth = 1.5; g.stroke(); label(g, t.vp, x + u * .1, y - u * .95 + .5, { font: `700 13px ${SANS}`, fill: '#fff', halo: null }); }
    }
  }
  names(g, cam, hexPx, busy) { // names step above the hex when troops stand on it; large towns are placed first
    const placed = [], free = r => !placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    for (const t of [...this.app.camp.map.towns].sort((a, b) => b.size - a.size || b.vp - a.vp)) {
      const big = t.size; if (!(big === 3 || big === 2 && hexPx > 17 || hexPx > 31)) continue; const [x, y] = cam.toS(...this.xy(t.hex)); if (x < -80 || y < -40 || x > cam.w + 80 || y > cam.h + 60) continue;
      const u = clamp(hexPx * .5, 7, 34), f = clamp(hexPx * (big === 3 ? .36 : big === 2 ? .31 : .26), big === 3 ? 13 : 12, big === 3 ? 27 : 21), font = `${big === 1 ? 'italic ' : ''}${f}px ${SERIF}`, up = hexPx < 40 ? -hexPx * .3 - f * .7 : -clamp(hexPx * .82, 32, 104) * .62 - f * .45, down = u * .55 + f * .6; g.font = font;
      const w = g.measureText(t.name).width / 2, spots = busy.has(t.hex) ? [[0, up], [0, up - f], [w + hexPx * .5, 0], [-w - hexPx * .5, 0]] : [[0, down], [0, -u * .7 - f * .5], [w + hexPx * .3, 0], [-w - hexPx * .3, 0]];
      const at = spots.map(([a, b]) => [x + a, y + b, [x + a - w, y + b - f * .45, x + a + w, y + b + f * .45]]).find(q => free(q[2])); if (!at) continue; placed.push(at[2]); label(g, t.name, at[0], at[1], { font, w: 3.5 });
    }
  }
  wagon(g, x, y, r) { g.fillStyle = '#f0e2b6'; g.strokeStyle = INK; g.lineWidth = Math.max(1, r * .12); g.beginPath(); g.ellipse(x, y - r * .3, r * .75, r * .5, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#8c6430'; g.fillRect(x - r * .75, y - r * .3, r * 1.5, r * .28); for (const q of [-.42, .42]) { g.beginPath(); g.arc(x + q * r, y + r * .12, r * .24, 0, 7); g.fillStyle = '#f0e2b6'; g.fill(); g.stroke(); } }
  comp(us) { // what a stack looks like: its strongest regiment of each arm
    const { camp } = this.app, T = camp.troopTypes, best = {}; for (const u of us) for (const e of u.els) { const a = T[e.t].arm, v = a === 'art' ? e.g || 0 : e.m; const k = best[a]; if (v && (!k || v > k.v)) best[a] = { v, sp: T[e.t].sprite, n: (k?.n || 0) + v }; else if (k) k.n += v; }
    return { best, side: us[0].side, men: us.reduce((n, u) => n + C.men(u), 0), units: us.length, order: us.every(u => u.order === 'B') ? 'B' : 'M', used: us.every(u => u.used >= 11 || u.fixed), fixed: us.every(u => u.fixed), rd: us.reduce((n, u) => n + C.readiness(u) * C.men(u), 0) / Math.max(1, us.reduce((n, u) => n + C.men(u), 0)), hungry: us.some(u => u.bread < 2), sel: us.some(u => this.app.sel.has(u.id)), text: null };
  }
  stack(g, x, y, hexPx, c, target, dir = null) {
    const F = this.app.camp.factions[c.side], flip = dir != null ? dir > 2 : c.side !== this.app.camp.first; if (hexPx < 40) return this.block(g, x, y, hexPx, c, F, target);
    const H = clamp(hexPx * .82, 32, 104), k = this.app.cam.k, base = y + H * .3, arms = ['art', 'cav', 'inf'].filter(a => c.best[a] && (a !== 'art' || !c.fixed || !c.best.inf)), place = { 1: [[0, 0]], 2: [[-.24, -.05], [.24, .06]], 3: [[.33, -.08], [-.3, -.03], [.06, .1]] }[arms.length] || [[0, 0]];
    g.beginPath(); g.ellipse(x, base, H * .58, H * .2, 0, 0, 7); g.fillStyle = F.color; g.globalAlpha = .88; g.fill(); g.globalAlpha = 1; g.strokeStyle = target ? '#d8281a' : c.sel ? '#ffe9a0' : F.light; g.lineWidth = target || c.sel ? 3 : 1.8; g.stroke();
    arms.forEach((a, i) => { const h = H * (a === 'inf' ? .84 : a === 'cav' ? .92 : .7), im = sprite(c.best[a].sp, h * k, flip), w = im.width / k, hh = im.height / k; g.drawImage(im, x + place[i][0] * H * (flip ? -1 : 1) - w / 2, base + place[i][1] * H - hh + H * .04, w, hh); });
    this.plate(g, x, base + H * .25, c, F, clamp(H * .23, 13, 19));
  }
  plate(g, x, y, c, F, f) {
    const t = c.text ?? short(c.men); g.font = `700 ${f}px ${SANS}`; const w = g.measureText(t).width + f * 1.75; pill(g, x, y, w, f * 1.32, 4); g.fillStyle = F.color; g.globalAlpha = c.used && !c.fixed ? .72 : 1; g.fill(); g.globalAlpha = 1; g.strokeStyle = F.light; g.lineWidth = 1.2; g.stroke(); label(g, t, x + f * .42, y + 1, { font: `700 ${f}px ${SANS}`, fill: '#fff', halo: null });
    const sx = x - w / 2 + f * .68; g.fillStyle = '#fbe9b0'; if (c.fixed) { g.beginPath(); star(g, sx, y, f * .42, 5, .5); g.fill(); } else if (c.order === 'B') for (const q of [-.22, .1]) g.fillRect(sx - f * .4, y + q * f, f * .8, f * .18); else { g.fillRect(sx - f * .26, y - f * .36, f * .2, f * .72); g.fillRect(sx + f * .04, y - f * .36, f * .2, f * .72); }
    if (c.rd != null) { const bw = w - 6; g.fillStyle = 'rgba(30,20,10,.6)'; g.fillRect(x - bw / 2, y + f * .78, bw, 3.5); g.fillStyle = c.rd > 75 ? '#86b05a' : c.rd > 50 ? '#dcae3c' : '#cf4a2c'; g.fillRect(x - bw / 2, y + f * .78, bw * c.rd / 100, 3.5); }
    if (c.hungry) { g.beginPath(); g.arc(x + w / 2, y - f * .6, f * .36, 0, 7); g.fillStyle = '#b02a1a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); label(g, '!', x + w / 2, y - f * .57, { font: `800 ${f * .62}px ${SANS}`, fill: '#fff', halo: null }); }
  }
  block(g, x, y, hexPx, c, F, target) { // far out: the wooden blocks of a Prussian Kriegsspiel
    const w = clamp(hexPx * .8, 13, 32), h = w * .56; g.fillStyle = 'rgba(30,20,10,.35)'; g.fillRect(x - w / 2 + 1.5, y - h / 2 + 2, w, h); g.fillStyle = F.color; g.fillRect(x - w / 2, y - h / 2, w, h); if (c.best?.cav && !c.best?.inf) { g.beginPath(); g.moveTo(x - w / 2, y + h / 2); g.lineTo(x + w / 2, y - h / 2); g.lineTo(x + w / 2, y + h / 2); g.closePath(); g.fillStyle = F.light; g.fill(); }
    g.strokeStyle = target ? '#ff3a22' : c.sel ? '#ffe9a0' : F.light; g.lineWidth = target || c.sel ? 2.6 : 1.3; g.strokeRect(x - w / 2, y - h / 2, w, h); if (hexPx > 24) label(g, c.text ?? short(c.men), x, y + h / 2 + 8, { font: `700 12px ${SANS}`, w: 3 });
  }
  sight(g, x, y, hexPx, is, target) { // the enemy as reported, which may be old or wrong
    const { camp, s } = this.app, side = camp.enemy(s.human), F = camp.factions[side], now = is.some(i => i.now), lv = Math.max(...is.map(i => i.lv)), n = is.reduce((a, i) => a + (i.est || 0), 0), age = s.turn - Math.max(...is.map(i => i.day)), text = lv === 1 && !n ? '?' : (lv === 3 && now ? '' : '~') + short(n); g.save(); if (!now) g.globalAlpha = age > 3 ? .3 : .58;
    const us = is.map(i => i.u).filter(u => u && C.live(u)); if (us.length && lv >= 2) this.stack(g, x, y, hexPx, { ...this.comp(us), text, rd: null, hungry: false, used: false, sel: false, order: lv === 3 && now ? this.comp(us).order : 'M' }, target);
    else if (hexPx < 40) this.block(g, x, y, hexPx, { best: {}, text, men: n }, F, target);
    else { const r = hexPx * .27; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = F.color; g.fill(); g.strokeStyle = target ? '#d8281a' : F.light; g.lineWidth = target ? 3 : 2; g.stroke(); label(g, '?', x, y + 1, { font: `${r * 1.35}px ${SERIF}`, fill: '#fff', halo: null }); if (n) label(g, '~' + short(n), x, y + r + 9, { font: `700 13px ${SANS}` }); }
    if (!now && hexPx >= 24) label(g, is.some(i => i.spy) && !age ? 'spy report' : age ? `${age} d ago` : 'today', x, y - hexPx * .5, { font: `600 12px ${SANS}`, fill: '#5a2017' }); g.restore();
  }
  async march(us, path, visible = () => true) { // animate a stack along hexes
    if (path.length < 2) return; const comp = this.comp(us); comp.sel = false; this.move = { ids: new Set(us.map(u => u.id)), comp, x: 0, y: 0, dir: 0 };
    for (let i = 1; i < path.length; i++) { const a = this.xy(path[i - 1]), b = this.xy(path[i]); this.move.dir = this.G.dirNb(path[i - 1], path[i]); if (!visible(path[i]) && !visible(path[i - 1])) continue; await tween(150, p => { this.move.x = a[0] + (b[0] - a[0]) * p; this.move.y = a[1] + (b[1] - a[1]) * p; }); } this.move = null; clock.dirty = true;
  }
}
const push = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); };
function chain(v, m) { // join single hexsides into river lines when a campaign gives no named rivers
  const E = [], K = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), at = new Map(); for (const [h, k, c] of m.riverSides) { const [x, y] = v.xy(h), a = corner(x, y, v.s, k), b = corner(x, y, v.s, k + 1), e = { a, b, c }; E.push(e); for (const p of [a, b]) push(at, K(p), e); }
  const out = []; for (const e of E) { if (e.done) continue; e.done = 1; const P = [e.a, e.b]; for (const end of [1, 0]) for (;;) { const p = end ? P[P.length - 1] : P[0], n = (at.get(K(p)) || []).find(q => !q.done && q.c === e.c); if (!n) break; n.done = 1; const o = K(n.a) === K(p) ? n.b : n.a; end ? P.push(o) : P.unshift(o); } out.push({ name: '', class: e.c, pts: P }); } return out;
}
