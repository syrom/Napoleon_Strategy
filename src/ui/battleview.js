// The battlefield: 24 x 20 hexes of 360 m. World units are hex sides.
import { clamp, clock, flag, hexPath, label, pill, SANS, SERIF, sprite, star, tween, wait } from './canvas.js';
import { paint, houses } from './terrain.js';
import * as B from '../core/battle.js';
import * as AI from '../core/battle-ai.js';
import { FORM, TERRAIN } from '../core/rules.js';
import { snd } from './audio.js';

const { BG } = B, dirv = k => { const a = (k * 60 - 60) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; }, fmt = n => n.toLocaleString('en-GB');
const about = n => fmt(Math.max(10, Math.round(n / 10) * 10)), cost = o => o.c ? `; its canister will hit about ${about(o.c)} of your men` : ''; // what a charge at a battery costs
export const oddsText = r => r >= 2 ? 'likely to break them' : r >= 1.3 ? 'should drive them back' : r >= .8 ? 'an even fight' : r >= .5 ? 'likely to be repulsed' : 'would be thrown back in disorder';
export class BattleView {
  constructor(app, b, done) {
    this.app = app; this.b = b; this.done = done; this.W = 24.5 * Math.sqrt(3); this.H = 30.5; this.me = b.human; this.ai = B.other(b, b.human); this.sel = null; this.hov = -1; this.pos = {}; this.fx = []; this.busy = false; this.grid = true; this.targets = new Map(); this.reach = null;
    const P = this.P = 46; this.bg = paint({ grid: BG, lvl: b.lvl, wood: b.cover.map(c => c === 'w'), P, seed: b.hex + 5 }); this.scenery(this.bg.getContext('2d'), P); this.path = new Path2D(); for (let i = 0; i < BG.n; i++) hexPath(this.path, ...BG.xy(i), 1); this.look();
  }
  scenery(g, P) {
    const { b } = this, wet = []; b.river.forEach((v, i) => { if (v) wet.push(i); }); const par = new Map(wet.map(i => [i, i])), root = i => { while (par.get(i) !== i) i = par.get(i); return i; }, E = [];
    for (const i of wet) for (let k = 0; k < 3; k++) { const j = BG.nb(i, k + 1); if (j >= 0 && b.river[j] && root(i) !== root(j)) { par.set(root(i), root(j)); E.push([i, j]); } }
    g.lineCap = g.lineJoin = 'round'; for (const [grow, c] of [[.16, '#40606e'], [0, '#8fb2bf'], [-.3, '#a9c8d0']]) { g.strokeStyle = c; for (const [i, j] of E) { const w = Math.min(b.river[i], b.river[j]) === 2 ? 1.05 : .3; g.lineWidth = Math.max(1.5, (w + grow * w * 1.2) * P); const [x1, y1] = BG.xy(i), [x2, y2] = BG.xy(j); g.beginPath(); g.moveTo(x1 * P, y1 * P); g.lineTo(x2 * P, y2 * P); g.stroke(); } for (const i of wet) if (!BG.neighbors(i).some(j => b.river[j])) { const [x, y] = BG.xy(i); g.fillStyle = c; g.beginPath(); g.ellipse(x * P, y * P, (.7 + grow) * P, (.45 + grow) * P, .3, 0, 7); g.fill(); } }
    for (const i of wet) if (b.bridge[i]) { const [x, y] = BG.xy(i), n = BG.neighbors(i).filter(j => b.river[j]).map(j => BG.xy(j)); let a = 0; if (n.length) { let sx = 0, sy = 0; for (const [u, v] of n) { const q = 2 * Math.atan2(v - y, u - x); sx += Math.cos(q); sy += Math.sin(q); } a = Math.atan2(sy, sx) / 2 + Math.PI / 2; } g.save(); g.translate(x * P, y * P); g.rotate(a); const L = b.river[i] === 2 ? .92 : .55, w = .27; g.fillStyle = '#c9ad77'; g.fillRect(-L * P, -w * P, L * 2 * P, w * 2 * P); g.strokeStyle = 'rgba(70,45,20,.55)'; g.lineWidth = 1; g.beginPath(); for (let q = -L; q < L; q += .12) { g.moveTo(q * P, -w * P); g.lineTo(q * P, w * P); } g.stroke(); g.strokeStyle = '#3a2814'; g.lineWidth = 3; g.beginPath(); g.moveTo(-L * P, -w * P); g.lineTo(L * P, -w * P); g.moveTo(-L * P, w * P); g.lineTo(L * P, w * P); g.stroke(); g.restore(); }
    const F = b.cover.map((c, i) => c === 'f' ? i : -1).filter(i => i >= 0); if (F.length) { let x = 0, y = 0; for (const i of F) { const p = BG.xy(i); x += p[0]; y += p[1]; } x *= P / F.length; y *= P / F.length; const r = Math.sqrt(F.length) * P * .98; for (const [q, c, w] of [[1.06, '#8d7a4c', 9], [1, '#d8c896', 5], [.82, '#8d7a4c', 3]]) { g.beginPath(); star(g, x, y, r * q, 7, .74); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } }
    b.cover.forEach((c, i) => { if (c === 'v' || c === 'f') { const [x, y] = BG.xy(i); houses(g, x * P, y * P, P, c === 'f' ? 6 : 7, i + 3); } });
  }
  xy(i) { return BG.xy(i); }
  at(x, y) { return BG.pick(x, y); }
  look() { this.vis = this.b.over ? new Set(this.b.units.map(u => u.id)) : B.visible(this.b, this.me); }
  seen(u) { return u.side === this.me || this.vis.has(u.id); }
  get mine() { return this.b.phase === 'fight' && this.b.turn === this.me && !this.b.over && !this.busy; }
  select(u) { this.sel = u && u.side === this.me && B.alive(u) ? u : null; this.refresh(); }
  refresh() { // what the selected unit could do
    const { b, sel: u } = this; this.targets = new Map(); this.reach = null; this.cells = null; this.look();
    if (u && b.phase === 'deploy') this.cells = B.deployCells(b, u);
    else if (u && this.mine && B.steady(u)) { if (!u.acted) this.reach = B.reachable(b, u, u.mp, this.vis); for (const t of b.units) if (t.side !== this.me && B.alive(t) && this.vis.has(t.id)) { const o = this.options(u, t); if (o.length) this.targets.set(t.id, o); } }
    clock.dirty = true; this.app.battlePanel();
  }
  options(u, t) { // everything u may do to t this hour, including closing up first
    const { b } = this, out = [], d = BG.dist(u.i, t.i); if (u.acted || !B.steady(u)) return out; const inf = B.arm(b, u) === 'inf';
    if (B.canFire(b, u)) { const e = B.fireEstimate(b, u, t); if (e > 0) out.push({ k: 'fire', e }); }
    if (d === 1 && B.canCharge(b, u)) out.push({ k: 'hit', r: B.odds(b, u, t), from: u.i });
    else if (d > 1 && this.reach && B.canCharge(b, u)) { let best = null, bf = null; for (const j of BG.neighbors(t.i)) { const r = this.reach.get(j); if (!r || r.blocked || j === u.i) continue; if (r.c <= u.mp - .5) { const v = B.odds(b, u, t, j); if (!best || v > best.r) best = { k: 'hit', r: v, from: j }; } if (inf) { const e = B.fireEstimate(b, u, t, j); if (e > 0 && (!bf || e > bf.e)) bf = { k: 'fire', e, from: j }; } } if (bf && !out.length) out.push(bf); if (best) out.push(best); }
    for (const o of out) if (o.k === 'hit') o.c = B.closingFire(b, t, u, o.from);
    return out;
  }
  gunHint(i, u) { // can the selected limbered battery still fire this hour?
    const { b, sel: s } = this; if (!s || !this.mine || s.acted || s.f !== 'lim' || !B.steady(s)) return ''; const need = Math.min(B.changeCost(b, s), B.maxMp(b, s));
    if (u && u.side !== this.me && this.seen(u)) { const e = s.mp >= need ? B.fireEstimate(b, s, u, s.i, 'unl') : 0; return e > 0 ? `<em>Unlimber where you stand to fire: about ${about(e)} hit</em>` : ''; }
    const r = i === s.i ? { c: 0 } : this.reach?.get(i); if (!r || r.blocked || u && u !== s) return ''; return s.mp - r.c >= need ? '<em>From here the guns can still unlimber and fire this hour</em>' : '<em>Too far to unlimber this hour</em>';
  }
  // ---- input
  hover(x, y, p) { const i = x == null ? -1 : this.at(x, y); if (i !== this.hov) { this.hov = i; clock.dirty = true; } this.app.tip(i >= 0 && p ? this.tipFor(i) : '', p); }
  tipFor(i) {
    const { b } = this, u = B.unitAt(b, i), out = []; if (u && this.seen(u)) { const T = b.types[u.t]; out.push(`<b>${u.n}</b> <span>${T.name}</span><br>${fmt(u.m)} men${u.g ? `, ${u.g} guns` : ''} · ${FORM[u.f].name} · ${B.stateName(u)}`); for (const o of this.targets.get(u.id) || []) out.push(o.k === 'fire' ? `<em>Fire${o.from != null ? ' after closing up' : ''}: about ${fmt(Math.round(o.e / 10) * 10)} hit</em>` : `<em>${B.arm(b, this.sel) === 'cav' ? 'Charge' : 'Assault'}: ${o.r.toFixed(1)} to 1, ${oddsText(o.r)}${cost(o)}</em>`); }
    const hint = this.gunHint(i, u); if (hint) out.push(hint);
    const c = { '.': 'Open ground', w: 'Woods', v: 'Village', f: 'Fortress' }[b.cover[i]], rv = b.bridge[i] ? 'bridge' : b.river[i] === 2 ? 'river, ford takes the whole hour' : b.river[i] ? 'stream' : ''; out.push(`<span>${b.names.find(n => n.i === i)?.name ? b.names.find(n => n.i === i).name + ', ' : ''}${rv ? rv : c.toLowerCase()}, ${b.lvl[i] * 20} m</span>`); return out.join('<br>');
  }
  tap(x, y, p) {
    const i = this.at(x, y), { b } = this; this.app.closePop(); if (i < 0 || this.busy || b.over) return; const t = B.unitAt(b, i), u = this.sel;
    if (b.phase === 'deploy') { if (u && this.cells?.has(i) && t !== u) { B.deployTo(b, u, i); snd('step'); this.refresh(); return; } this.select(t && t.side === this.me ? t : null); return; }
    if (t && t.side !== this.me && this.vis.has(t.id)) { const o = u && this.targets.get(t.id); if (!o) { this.app.battlePanel(t); return; } if (o.length === 1 && matchMedia('(hover:hover)').matches) return this.act(u, t, o[0]); this.app.pop(p, o.map(q => ({ t: q.k === 'fire' ? `${q.from != null ? 'Close up and fire' : 'Fire'}<small>about ${fmt(Math.round(q.e / 10) * 10)} hit</small>` : `${q.from !== u.i ? 'Advance and ' : ''}${B.arm(b, u) === 'cav' ? (q.from !== u.i ? 'charge' : 'Charge') : q.from !== u.i ? 'assault' : 'Assault'}<small>${q.r.toFixed(1)} to 1, ${oddsText(q.r)}${cost(q)}</small>`, f: () => this.act(u, t, q) }))); return; }
    if (t && t.side === this.me) return this.select(t === u ? null : t);
    if (u && this.mine && this.reach?.get(i) && !this.reach.get(i).blocked && i !== u.i) return this.go(u, i); this.select(null);
  }
  alt(x, y) { const u = this.sel, i = this.at(x, y); if (u && this.mine && i >= 0 && i !== u.i) { B.turnTo(this.b, u, BG.dirTo(u.i, i)); this.refresh(); } }
  turn(d) { const u = this.sel; if (u && this.mine) { B.turnTo(this.b, u, (u.d + d + 6) % 6); this.refresh(); } }
  form(f) { const u = this.sel, { b } = this; if (!u) return; if (b.phase === 'deploy') { B.deployForm(b, u, f); snd('step'); } else if (this.mine) { if (B.setForm(b, u, f).length) snd('drum'); } this.refresh(); }
  async go(u, i) { this.busy = true; await this.play(B.move(this.b, u, i, this.vis)); this.busy = false; if (this.checkOver()) return; this.refresh(); }
  async act(u, t, o) { this.busy = true; this.app.battlePanel(); if (o.from != null && o.from !== u.i) await this.play(B.move(this.b, u, o.from, this.vis)); if (!B.alive(t)) { this.busy = false; return this.refresh(); } const near = BG.dist(u.i, t.i); if (o.k === 'fire') await this.play(B.fire(this.b, u, t)); else if (near === 1) await this.play(B.assault(this.b, u, t)); this.busy = false; if (this.checkOver()) return; if (!B.steady(u)) this.sel = null; this.refresh(); }
  next() { const L = this.b.units.filter(u => u.side === this.me && B.steady(u) && !u.acted && (this.b.phase === 'deploy' || u.mp > 0 || u.f === 'unl')); if (!L.length) return this.select(null); const u = L[(L.indexOf(this.sel) + 1) % L.length]; this.select(u); const [x, y] = this.xy(u.i), c = this.app.cam; if (!c.shows(x, y, 60)) this.app.flyTo(x, y); }
  // ---- turns
  async begin() { const { b } = this; this.sel = null; this.busy = true; const ev = AI.begin(b); snd('drumroll'); this.refresh(); await this.play(ev); this.busy = false; if (b.turn !== this.me) await this.enemy(); else this.newHour(); }
  async endHour() { if (!this.mine) return; this.sel = null; this.busy = true; const ev = B.endTurn(this.b); this.refresh(); await this.play(ev); this.busy = false; if (!this.checkOver()) await this.enemy(); }
  async enemy() {
    const { b } = this; this.busy = true; this.app.battlePanel(); for (const ev of AI.aiTurn(b)) { await this.play(ev, true); this.look(); if (b.over) break; }
    if (!b.over) { const ev = B.endTurn(b); this.look(); await this.play(ev); } this.busy = false; if (!this.checkOver()) this.newHour();
  }
  newHour() { this.refresh(); this.app.battleHour?.(); }
  async staffHour() { if (!this.mine) return; this.sel = null; this.busy = true; for (const ev of AI.aiTurn(this.b, this.me)) { await this.play(ev); this.look(); if (this.b.over) break; } this.busy = false; if (!this.checkOver()) await this.endHour(); }
  async resolve() { this.busy = true; this.sel = null; this.app.battlePanel(); await wait(30); AI.autoResolve(this.b); this.busy = false; this.checkOver(); }
  leave() { B.withdraw(this.b, this.me); this.checkOver(); }
  checkOver() { if (!this.b.over) return false; if (this.ended) return true; this.ended = true; this.look(); this.sel = null; this.targets = new Map(); this.reach = null; this.app.battlePanel(); clock.dirty = true; this.app.battleOver(this); return true; }
  // ---- animation of events
  async play(ev, foe = false) {
    const { b } = this, by = id => b.units.find(u => u.id === id); for (const e of ev) if (e.e === 'melee') { this.pos[e.u] = this.xy(e.from); this.pos[e.t] = this.xy(e.at); }
    for (const e of ev) {
      const u = e.u && by(e.u);
      if (e.e === 'move') { if (e.path.length < 2) continue; const show = u.side === this.me || this.vis.has(u.id) || B.visible(b, this.me).has(u.id); if (show) { snd(B.arm(b, u) === 'cav' ? 'hoof' : 'step'); for (let s = 1; s < e.path.length; s++) { const a = this.xy(e.path[s - 1]), c = this.xy(e.path[s]); await tween(B.arm(b, u) === 'cav' ? 85 : 125, p => { this.pos[u.id] = [a[0] + (c[0] - a[0]) * p, a[1] + (c[1] - a[1]) * p]; }); } } delete this.pos[u.id]; this.look(); }
      else if (e.e === 'fire') { const t = by(e.t); if (!this.seen(t) && !this.seen(u)) continue; const a = this.xy(u.i), c = this.xy(t.i); snd(e.gun ? 'cannon' : 'musket'); this.shot(a, c, e.gun); if (e.gun) await tween(170, p => { this.ball = [a[0] + (c[0] - a[0]) * p, a[1] + (c[1] - a[1]) * p - Math.sin(p * Math.PI) * .5]; }); this.ball = null; this.float(c, '−' + fmt(e.n), '#9c1f12'); await wait(foe ? 260 : 200); }
      else if (e.e === 'melee') await this.melee(e, u, by(e.t)); else if (e.e === 'rout' && this.seen(u)) { this.float(this.pos[u.id] || this.xy(u.i), 'Routs', '#9c1f12', 1); await wait(150); }
      else if (e.e === 'rally' && this.seen(u)) this.float(this.xy(u.i), 'Rallies', '#24512a'); else if (e.e === 'arrive' && this.seen(u)) { this.float(this.xy(u.i), 'Arrives', '#24407c'); snd('drum'); await wait(120); }
      else if (e.e === 'ambush') { this.float(this.xy(u.i), 'Contact', '#9c1f12', 1); await wait(250); } else if (e.e === 'form' && foe && this.vis.has(u.id)) await wait(60);
    }
    this.pos = {}; clock.dirty = true;
  }
  async melee(e, u, t) {
    const a = this.xy(e.from), c = this.xy(e.at); if (!this.seen(u) && !this.seen(t)) { delete this.pos[u.id]; delete this.pos[t.id]; return; } const cav = B.arm(this.b, u) === 'cav'; if (e.square === 'formed') this.float(c, 'Square', '#24407c', 1); snd(cav ? 'hoof' : 'drum'); if (e.a > 0 && e.res !== 'evade') { snd(e.canister ? 'cannon' : 'musket'); this.shot(c, a, !!e.canister); }
    await tween(cav ? 260 : 380, p => { const q = p * .62; this.pos[u.id] = [a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q]; }); if (e.res !== 'evade' && e.res !== 'stopped') { snd('clash'); for (let k = 0; k < 5; k++) this.puff(c[0] + (Math.random() - .5), c[1] + (Math.random() - .5) * .6, .3, '#b9a47a'); }
    const W = { broken: 'Broken', pushed: 'Driven back', stand: 'Held', repulsed: 'Repulsed', shattered: 'Shattered', stopped: 'Stopped by fire', evade: 'Horse evade', guns: `${e.guns} guns taken` }[e.res]; if (W) this.float([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - .5], W, '#2a2117', 1); if (e.d) this.float(c, '−' + fmt(e.d), '#9c1f12'); if (e.a) this.float(a, '−' + fmt(e.a), '#9c1f12');
    const end = this.xy(u.i), s = this.pos[u.id], back = (e.dp || [e.at]).map(i => this.xy(i)); await tween(420, p => { const k = p * (back.length - 1), i = Math.min(back.length - 2, Math.floor(k)); if (back.length > 1) this.pos[t.id] = [back[i][0] + (back[i + 1][0] - back[i][0]) * (k - i), back[i][1] + (back[i + 1][1] - back[i][1]) * (k - i)]; this.pos[u.id] = [s[0] + (end[0] - s[0]) * p, s[1] + (end[1] - s[1]) * p]; }); delete this.pos[u.id]; delete this.pos[t.id]; await wait(180);
  }
  float(p, t, c, big = 0) { if (clock.speed) this.fx.push({ k: 't', x: p[0], y: p[1] - .7, t, c, big, a: 0, L: 1500 }); }
  puff(x, y, r, c = '#f4efe2', L = 2600) { if (clock.speed) this.fx.push({ k: 'p', x, y, r, c, a: 0, L: L * (.7 + Math.random() * .6), vx: .1 + Math.random() * .12, vy: -.05 }); }
  shot(a, c, gun) { const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ux = (c[0] - a[0]) / d, uy = (c[1] - a[1]) / d; for (let k = 0; k < (gun ? 6 : 9); k++) { const l = gun ? (Math.random() - .5) * .8 : (k / 8 - .5) * 1.4; this.puff(a[0] + ux * (.7 + Math.random() * .25) - uy * l, a[1] + uy * (.7 + Math.random() * .2) + ux * l - .15, gun ? .3 : .2); } }
  step(dt) { if (!this.fx.length) return; for (const f of this.fx) f.a += dt * Math.max(1, clock.speed); this.fx = this.fx.filter(f => f.a < f.L); clock.dirty = true; }
  // ---- drawing
  draw(g, cam, now) {
    const { b } = this, z = cam.z, px = 1 / z; cam.apply(g); g.imageSmoothingQuality = 'high'; g.drawImage(this.bg, 0, 0, this.bg.width / this.P, this.bg.height / this.P); if (this.grid) { g.strokeStyle = 'rgba(50,38,20,.2)'; g.lineWidth = px; g.stroke(this.path); }
    if (b.hour < b.fogUntil || b.rain) { const r = B.sightRange(b), near = new Set(); for (const u of b.units) if (u.side === this.me && B.alive(u)) for (const j of BG.within(u.i, r)) near.add(j); const p = new Path2D(); for (let i = 0; i < BG.n; i++) if (!near.has(i)) hexPath(p, ...BG.xy(i), 1.03); g.fillStyle = b.rain && b.hour >= b.fogUntil ? 'rgba(130,140,146,.4)' : 'rgba(236,234,226,.72)'; g.fill(p); }
    const fill = (set, c, s = .94) => { const p = new Path2D(); for (const i of set) hexPath(p, ...BG.xy(i), s); g.fillStyle = c; g.fill(p); }; if (this.cells) fill([...this.cells].filter(i => i !== this.sel.i), 'rgba(255,240,170,.45)'); if (this.reach && !this.busy) fill([...this.reach].filter(([i, r]) => !r.blocked && i !== this.sel.i).map(x => x[0]), 'rgba(255,241,168,.45)');
    if (this.sel && !this.busy) { const [x, y] = BG.xy(this.sel.i); g.beginPath(); hexPath(g, x, y, .94); g.fillStyle = 'rgba(255,236,150,.5)'; g.fill(); g.strokeStyle = '#a8321e'; g.lineWidth = 2.5 * px; g.stroke(); }
    if (!this.busy) for (const [id, o] of this.targets) { const t = b.units.find(u => u.id === id), [x, y] = BG.xy(t.i); g.beginPath(); hexPath(g, x, y, .93); g.fillStyle = 'rgba(190,40,24,.24)'; g.fill(); g.strokeStyle = '#b5281a'; g.setLineDash(o.some(q => q.k === 'hit') ? [] : [5 * px, 4 * px]); g.lineWidth = 2.4 * px; g.stroke(); g.setLineDash([]); }
    if (this.hov >= 0) { g.beginPath(); hexPath(g, ...BG.xy(this.hov), .96); g.strokeStyle = 'rgba(42,33,23,.7)'; g.lineWidth = 1.5 * px; g.stroke(); const r = this.reach?.get(this.hov); if (r && !r.blocked && !this.busy && this.hov !== this.sel.i) { const P = B.pathTo(this.reach, this.hov).map(i => BG.xy(i)); g.beginPath(); g.moveTo(...P[0]); for (const p of P) g.lineTo(...p); g.strokeStyle = '#24407c'; g.lineWidth = 3 * px; g.stroke(); } }
    cam.screen(g); const f = clamp(z * .5, 13, 24); const taken = new Set(b.units.filter(u => u.i >= 0 && u.st !== 'gone' && u.st !== 'off').map(u => u.i)); for (const n of b.names) { const [x, y] = cam.toS(...BG.xy(n.i)); label(g, n.name, x, y + z * (taken.has(n.i) ? -1.15 : .98), { font: `${n.rank > 1 ? '' : 'italic '}${f * (n.rank > 1 ? 1.15 : 1)}px ${SERIF}`, w: 4 }); }
    for (const o of b.obj) { const [x, y] = BG.xy(o.i), [sx, sy] = cam.toS(x + .62, y - .3), F = this.app.camp.factions[o.owner]; flag(g, sx, sy, z * 1.05, F.color, F.light); label(g, String(o.v), sx + z * .36, sy - z * .77, { font: `700 ${Math.max(12, z * .4)}px ${SANS}`, fill: '#fff', halo: null }); if (!b.names.some(n => n.i === o.i)) label(g, o.name, sx - z * .6, sy + z * 1.28, { font: `italic ${f}px ${SERIF}`, w: 4 }); }
    const L = b.units.filter(u => B.alive(u) && u.i >= 0 && (this.seen(u) || this.pos[u.id])).map(u => ({ u, p: this.pos[u.id] || BG.xy(u.i) })).sort((a, c) => a.p[1] - c.p[1]); for (const o of L) this.unit(g, cam, o.u, o.p, now); for (const o of L) this.tag(g, cam, o.u, o.p);
    if (this.ball) { const [x, y] = cam.toS(...this.ball); g.beginPath(); g.arc(x, y, Math.max(3, z * .1), 0, 7); g.fillStyle = '#1c1712'; g.fill(); }
    for (const q of this.fx) { const p = q.a / q.L; if (q.k === 'p') { const [x, y] = cam.toS(q.x + q.vx * p * 5, q.y + q.vy * p * 6); g.globalAlpha = .62 * (1 - p) ** 1.3; g.fillStyle = q.c; g.beginPath(); g.arc(x, y, q.r * z * (1 + p * 2.4), 0, 7); g.fill(); g.globalAlpha = 1; } }
    for (const q of this.fx) if (q.k === 't') { const p = q.a / q.L, [x, y] = cam.toS(q.x, q.y - p * .9); g.globalAlpha = p > .7 ? (1 - p) / .3 : 1; label(g, q.t, x, y, { font: q.big ? `${Math.max(17, z * .62)}px ${SERIF}` : `800 ${Math.max(14, z * .45)}px ${SANS}`, fill: q.c, halo: 'rgba(255,248,226,.95)', w: 4 }); g.globalAlpha = 1; }
    if (b.rain) { g.strokeStyle = 'rgba(70,84,96,.25)'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 160; k++) { const x = (k * 97.3) % cam.w, y = (k * 57.7) % cam.h; g.moveTo(x, y); g.lineTo(x - 4, y + 13); } g.stroke(); }
  }
  slots(u) { // figure positions in the unit's own frame: [forward, sideways]
    const a = B.arm(this.b, u), out = [], grid = (n, wide, gapF, gapL) => { for (let i = 0; i < n; i++) { const r = (i / wide) | 0, inRow = Math.min(wide, n - r * wide); out.push([-r * gapF, (i % wide - (inRow - 1) / 2) * gapL]); } const m = out[out.length - 1][0] / 2; out.forEach(p => { p[0] -= m; }); };
    if (a === 'inf') { const n = clamp(Math.ceil(u.m / 210), 2, 10); if (u.st === 'rout') { for (let i = 0; i < n; i++) out.push([Math.sin(i * 2.4) * .5, Math.cos(i * 3.7) * .55]); } else if (u.f === 'line') grid(n, Math.max(3, Math.ceil(n / 2)), .3, .29); else if (u.f === 'att') grid(n, 3, .27, .3); else if (u.f === 'col') grid(n, 2, .26, .24); else for (let i = 0; i < n; i++) { const t = i / n * 6.283; out.push([Math.cos(t) * .44, Math.sin(t) * .52]); } }
    else if (a === 'cav') { const n = clamp(Math.ceil(u.m / 190), 1, 6); if (u.st === 'rout') for (let i = 0; i < n; i++) out.push([Math.sin(i * 2.4) * .5, Math.cos(i * 3.7) * .5]); else grid(n, u.f === 'chg' ? Math.max(2, Math.ceil(n / 2)) : 2, .48, u.f === 'chg' ? .48 : .34); } else grid(clamp(Math.ceil(u.g / 7), 1, 3), u.f === 'unl' ? 3 : 1, .42, .56); return out;
  }
  unit(g, cam, u, p, now) {
    const { b } = this, z = cam.z, F = this.app.camp.factions[u.side], v = dirv(u.d), l = [-v[1], v[0]], [cx, cy] = cam.toS(...p), a = B.arm(b, u), T = b.types[u.t], flip = u.st === 'rout' ? u.d < 3 : u.d > 2, h = z * (a === 'inf' ? .98 : a === 'cav' ? 1.12 : .8), done = this.mine && u.side === this.me && (u.acted || u.mp <= 0 && u.f !== 'unl');
    g.save(); g.translate(cx, cy); g.beginPath(); g.ellipse(0, z * .1, z * .8, z * .62, 0, 0, 7); g.fillStyle = F.color; g.globalAlpha = done ? .2 : .36; g.fill(); g.globalAlpha = 1; g.strokeStyle = u.st === 'rout' ? '#fff' : u.st === 'shk' ? '#e08a2c' : F.light; g.lineWidth = u.st === 'ok' ? 1.5 : 2.6; if (u.st === 'rout') g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]);
    if (u.f !== 'sq' && u.st !== 'rout') { const q = z * .98; g.beginPath(); g.moveTo(v[0] * q, v[1] * q); g.lineTo((v[0] * .74 + l[0] * .2) * z, (v[1] * .74 + l[1] * .2) * z); g.lineTo((v[0] * .74 - l[0] * .2) * z, (v[1] * .74 - l[1] * .2) * z); g.closePath(); g.fillStyle = F.color; g.fill(); g.strokeStyle = '#fbf0cc'; g.lineWidth = 1.2; g.stroke(); } g.restore();
    const im = sprite(T.sprite, h * cam.k, flip, u.st === 'rout'), w = im.width / cam.k, hh = im.height / cam.k, S = this.slots(u).map(([f, s]) => [p[0] + v[0] * f + l[0] * s, p[1] + (v[1] * f + l[1] * s) * .82]).sort((m, n) => m[1] - n[1]); for (const q of S) { const [x, y] = cam.toS(...q); g.drawImage(im, x - w / 2, y - hh + z * .24, w, hh); }
  }
  tag(g, cam, u, p) {
    const z = cam.z, F = this.app.camp.factions[u.side], a = B.arm(this.b, u), f = clamp(z * .36, 12, 17), [x, y0] = cam.toS(...p), y = y0 + z * .62, t = a === 'art' ? `${u.g} guns` : fmt(Math.round(u.m / 10) * 10); g.font = `700 ${f}px ${SANS}`; const w = Math.max(g.measureText(t).width + 9, z * .9); pill(g, x, y, w, f * 1.25, 3); g.fillStyle = F.color; g.fill(); g.strokeStyle = F.light; g.lineWidth = 1; g.stroke(); label(g, t, x, y + .5, { font: `700 ${f}px ${SANS}`, fill: '#fff', halo: null });
    g.fillStyle = 'rgba(30,20,10,.7)'; g.fillRect(x - w / 2, y + f * .7, w, 4); g.fillStyle = u.st === 'rout' ? '#ddd' : u.c < 30 ? '#cf4a2c' : u.c < 60 ? '#dcae3c' : '#86b05a'; g.fillRect(x - w / 2, y + f * .7, w * u.c / 100, 4);
  }
}
