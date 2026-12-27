// Screens, turns and orders. All rules live in src/core; this file only asks the core and shows the answer.
import './style.css';
import texts from 'campaign-modules';
import { Cam, clock, dpr, figHtml, input, poke, ready, tick, tween, wait } from './canvas.js';
import { MapView, short } from './mapview.js';
import { BattleView } from './battleview.js';
import * as P from './panels.js';
import { Tutor, practice } from './tutorial.js';
import { snd, setSound, soundOn } from './audio.js';
import * as C from '../core/campaign.js';
import { prepare, validate } from '../core/campaign-data.js';
import { supplyMap } from '../core/supply.js';
import { knownIds, seenHexes } from '../core/recon.js';
import { aiStep, apply, wantsEvade } from '../core/campaign-ai.js';
import { autoResolve } from '../core/battle-ai.js';
import { CAMP } from '../core/rules.js';

const $ = q => document.querySelector(q), frame = () => new Promise(requestAnimationFrame);
class App {
  constructor() {
    this.cv = $('#cv'); this.g = this.cv.getContext('2d'); this.cam = new Cam(this.cv); this.view = null; this.sel = new Set(); this.selHex = -1; this.ov = { supply: false, recon: false, grid: true, goals: false }; this.mods = texts.map(t => ({ text: t, d: JSON.parse(t) })); this.set = { mod: 0, human: 'fr', level: 'normal' }; this.busy = false; this.mode = null;
    input(this.cv, this.cam, () => this.view); addEventListener('resize', () => this.layout()); addEventListener('keydown', e => this.key(e));
    document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) { if (!e.target.closest('#pop')) this.closePop(); return; } const [a, ...r] = b.dataset.a.split(':'); snd('paper'); this.act(a, r.join(':'), b); });
    let t0 = performance.now(); const loop = t => { const dt = Math.min(60, t - t0); t0 = t; tick(dt); this.view?.step?.(dt); if (clock.dirty) { clock.dirty = false; this.draw(t); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  draw(t = performance.now()) { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2b2d2c'; g.fillRect(0, 0, this.cv.width, this.cv.height); this.view?.draw(g, this.cam, t); }
  layout() { const wide = innerWidth > 900, on = !!this.view; this.cam.inset = { l: wide && on && this.tutor?.on ? 390 : 0, t: on ? $('#bar').offsetHeight : 0, r: wide && on ? 348 : 0, b: !wide && on ? Math.min(innerHeight * .4, 330) : 0 }; document.documentElement.style.setProperty('--bar', `${this.cam.inset.t}px`); this.cam.resize(); this.cam.bound(); poke(); }
  // ---- screens
  async start() { await Promise.all([ready, document.fonts?.ready]); this.title(); document.body.classList.add('ready'); }
  title() { this.tutor?.stop(); this.view = null; this.s = null; document.body.dataset.screen = 'title'; $('#title').innerHTML = P.titleHtml(); this.closeDlg(); this.tip(''); this.layout(); }
  setup() { $('#title').innerHTML = P.setupHtml(this); }
  async begin(mod, human, level, seed) { const camp = await prepare(JSON.parse(mod.text)); this.enter(camp, C.newGame(camp, { human, level, seed })); if (!this.tutor?.on) await this.briefing(); this.morning = JSON.stringify(this.s); if (this.s.side !== this.s.human) await this.runAi(); }
  enter(camp, s) { this.camp = camp; this.s = s; this.events = []; this.seenLog = 0; this.map = new MapView(this); this.view = this.map; this.clear(); document.body.dataset.screen = 'map'; this.cam.world(this.map.W, this.map.H, 16); this.refresh(); this.layout(); const own = s.units.filter(u => u.side === s.human && !u.fixed); this.cam.z = Math.max(this.cam.min, Math.min(11, innerWidth > 900 ? 9.6 : 7.6)); let x = 0, y = 0; for (const u of own) { const p = this.map.xy(u.hex); x += p[0]; y += p[1]; } this.cam.x = x / own.length; this.cam.y = y / own.length; this.cam.bound(); poke(); }
  briefing() { return this.dialog({ title: this.camp.title, html: P.briefHtml(this), wide: true, buttons: [{ k: 'go', t: 'Take command', c: 'main' }] }); }
  // ---- state for the views
  clear() { this.sel.clear(); this.selHex = -1; this.R = null; this.attackable = null; this.mode = null; }
  clearSel() { this.clear(); this.refresh(); }
  refresh() {
    const { camp, s } = this; if (!s) return; this.seen = seenHexes(camp, s, s.human); this.sup = supplyMap(camp, s, s.human, knownIds(s, s.human)); for (const id of [...this.sel]) { const u = C.unit(s, id); if (!u || !C.live(u) || u.hex !== this.selHex) this.sel.delete(id); }
    this.reach(); this.bar(); this.panel(); poke();
  }
  selected() { return [...this.sel].map(id => C.unit(this.s, id)).filter(Boolean); }
  reach() { // hexes every selected formation can reach, limited by the slowest
    const { camp, s } = this, us = this.selected().filter(u => !u.fixed); this.R = null; this.attackable = null; this.note = ''; if (!us.length || s.side !== s.human || s.over) return; const need = new Set(us.filter(u => C.needsOrder(s, u)).map(u => u.corps)).size;
    if (need > s.orders[s.human]) { this.note = s.orders[s.human] ? `These troops need ${need} orders; ${s.orders[s.human]} left today.` : 'No orders left today.'; } else {
      const M = us.map(u => ({ u, m: C.reach(camp, s, u) })), R = new Map(), mass = us.reduce((n, u) => n + C.men(u), 0), at = new Map(); for (const u of s.units) if (u.side === s.human && C.live(u) && !this.sel.has(u.id)) at.set(u.hex, (at.get(u.hex) || 0) + C.men(u));
      for (const [i] of M[0].m) { let w = null, forced = false, ok = true; for (const o of M) { const r = o.m.get(i); if (!r) { ok = false; break; } if (!w || r.h + o.u.used > w.t) w = { t: r.h + o.u.used, h: r.h, m: o.m }; if (r.h + o.u.used > C.marchHours(camp, o.u) + .01) forced = true; } if (!ok) continue; R.set(i, { h: w.h, p: i === this.selHex ? -1 : 1, forced, full: i !== this.selHex && (at.get(i) || 0) + mass > CAMP.stackMen, get path() { return C.route(w.m, i); } }); } this.R = R;
    }
    const near = new Set(); for (const i of Object.values(s.intel[s.human])) if (i.now) for (const u of us) if (camp.map.grid.dist(u.hex, i.hex) === 1 && C.attackers(camp, s, i.hex, s.human).some(x => x.u === u)) near.add(i.hex); this.attackable = near;
  }
  pick(hex, ids = null) { const { s } = this, us = C.unitsAt(s, hex, s.human); this.selHex = hex; this.sel.clear(); if (ids) ids.forEach(i => this.sel.add(i)); else { const f = us.find(u => !u.fixed && u.used < 11) || us.find(u => !u.fixed); if (f) us.filter(u => u.corps === f.corps && !u.fixed).forEach(u => this.sel.add(u.id)); else if (us[0]) this.sel.add(us[0].id); } this.refresh(); }
  // ---- map orders
  async tapHex(i) {
    this.closePop(); if (this.busy) return; const { camp, s } = this; if (this.mode === 'spy') { this.mode = null; const r = C.sendSpy(camp, s, s.human, i); this.toast(r == null ? 'No orders left for a spy.' : r.length ? `Agents report ${r.length} formation${r.length > 1 ? 's' : ''} around ${C.nameOf(camp, i).replace('near ', '')}. One report in five is wrong.` : 'The agents bring nothing certain.'); this.refresh(); return; }
    if (this.attackable?.has(i) && s.side === s.human) return this.attackDlg(i); const own = C.unitsAt(s, i, s.human), r = this.R?.get(i), can = r && i !== this.selHex && this.sel.size;
    if (own.length && can && !r.full) { const p = this.cam.toS(...this.map.xy(i)); return this.pop(p, [{ t: `March here and join<small>${r.h.toFixed(1)} hours${r.forced ? ', forced march' : ''}</small>`, f: () => this.marchSel(i) }, { t: 'Select these troops instead', f: () => this.pick(i) }]); }
    if (own.length) return this.pick(i); if (can) { if (r.full) return this.toast('Too many men for one hex: 42,000 is the limit.'); return this.marchSel(i); } this.clear(); this.selHex = i; this.refresh();
  }
  async marchSel(to) {
    const { camp, s, map } = this, us = this.selected().filter(u => !u.fixed).sort((a, b) => C.isLight(camp, b) - C.isLight(camp, a)); this.busy = true; this.R = null; let goal = to, contact = null; const moved = []; const before = knownIds(s, s.human), start = this.selHex; snd('step');
    for (const u of us) { if (u.hex === goal) continue; const r = C.march(camp, s, u, goal); if (!r) continue; moved.push({ u, path: r.path }); if (r.contact != null) { contact = r.contact; goal = r.path.at(-1); if (goal === start) break; } }
    if (moved.length) { this.selHex = -1; await map.march(moved.map(m => m.u), moved.reduce((a, m) => m.path.length > a.length ? m.path : a, [])); }
    this.busy = false; const end = moved.at(-1)?.u.hex ?? start; if (contact != null) { snd('bell'); this.toast(`Contact with the enemy ${C.nameOf(camp, contact).replace(/^(?!near|in)/, 'at ')}. The march stops.`); } else { const fresh = [...knownIds(s, s.human)].filter(k => !before.has(k)).length; if (fresh) { snd('bell'); this.toast(`${fresh} enemy formation${fresh > 1 ? 's' : ''} sighted.`); } }
    this.pick(end, moved.filter(m => m.u.hex === end).map(m => m.u.id)); this.checkOver();
  }
  async attackDlg(hex) {
    const { camp, s } = this, A = C.attackers(camp, s, hex, s.human), chosen = new Set(A.filter(x => this.sel.has(x.u.id)).map(x => x.u.id)); const r = await this.dialog({ title: `Attack ${C.nameOf(camp, hex).replace(/^near /, 'the enemy near ')}`, wide: true, html: '<div id="atk"></div>', buttons: [{ k: 'go', t: 'Give battle', c: 'main' }, { k: null, t: 'Not yet' }], mount: el => { const box = el.querySelector('#atk'), show = () => { box.innerHTML = P.attackHtml(this, hex, A, chosen); el.querySelector('[data-k=go]').disabled = !chosen.size; }; box.addEventListener('change', e => { const id = e.target.value; e.target.checked ? chosen.add(id) : chosen.delete(id); show(); }); show(); } });
    if (r !== 'go') return; if (!C.attack(camp, s, hex, [...chosen])) return this.toast('No orders left for this attack.'); this.clear(); await this.battle(); this.refresh();
  }
  /** Runs s.pending to its end: evasion, battlefield or staff, report. */
  async battle() {
    const { camp, s } = this, p = s.pending, mine = p.att === s.human; this.busy = true; this.R = null; const [x, y] = this.map.xy(p.hex); if (!this.cam.shows(x, y, 80)) await this.flyTo(x, y);
    if (mine && wantsEvade(camp, s)) { const names = C.unitsAt(s, p.hex, p.def).map(C.corpsName).join(', '); const e = C.evade(camp, s); this.busy = false; this.refresh(); await this.dialog({ title: 'The enemy slips away', html: `<p>${P.esc(names)} refuses battle and falls back, losing ${P.fmt(e.n)} men in the rearguard. Your troops occupy ${P.esc(p.place)}.</p>`, buttons: [{ k: 1, t: 'Continue', c: 'main' }] }); return this.checkOver(); }
    if (!mine) snd('drumroll'); const ev = mine ? null : C.evadeInfo(camp, s), k = await this.dialog({ title: `${mine ? 'Battle' : 'You are attacked'} ${/^(near|in)/.test(p.place) ? p.place : 'at ' + p.place}`, wide: true, html: P.battleHtml(this, p, ev), buttons: [{ k: 'fight', t: 'Command on the battlefield', c: 'main' }, { k: 'auto', t: 'Leave it to the staff' }, ...(ev ? [{ k: 'evade', t: `Withdraw (${(ev.loss * 100).toFixed(1)}% loss)` }] : [])], must: true });
    if (k === 'evade') { const e = C.evade(camp, s); this.busy = false; this.refresh(); this.toast(`Your troops withdraw, losing ${P.fmt(e.n)} men.`); return this.checkOver(); }
    let b = C.openBattle(camp, s); if (k === 'fight') { b = await this.fight(b); } else { await frame(); autoResolve(b); } const rep = C.closeBattle(camp, s, b); this.busy = false; this.refresh(); snd(rep.winner === s.human ? 'win' : 'lose');
    await this.dialog({ title: `${camp.factions[rep.winner].adj || camp.factions[rep.winner].name} victory ${/^(near|in)/.test(rep.place) ? rep.place : 'at ' + rep.place}`, wide: true, html: P.reportHtml(this, rep), buttons: [{ k: 1, t: 'Return to the map', c: 'main' }] }); this.checkOver();
  }
  fight(b) { // resolves when the battle is over and the player leaves the field
    return new Promise(ok => { const keep = { x: this.cam.x, y: this.cam.y, z: this.cam.z }; this.b = b; this.leaveField = () => { this.view = this.map; this.bv = null; this.b = null; document.body.dataset.screen = this.map ? 'map' : 'title'; if (this.map) this.cam.world(this.map.W, this.map.H, 16); this.layout(); Object.assign(this.cam, keep); this.cam.bound(); poke(); ok(b); }; this.closeDlg(); const v = this.bv = new BattleView(this, b); this.view = v; document.body.dataset.screen = 'battle'; this.cam.world(v.W, v.H, 70); this.layout(); this.frame(v, b); v.refresh(); this.tutor?.battle(); });
  }
  frame(v, b) { // open on the troops and the ground they fight for
    const { cam } = this, P = [...b.units.filter(u => u.i >= 0).map(u => v.xy(u.i)), ...b.obj.filter(o => o.v > 1).map(o => v.xy(o.i))], X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); cam.z = Math.min(innerWidth > 900 ? 46 : 30, Math.max(innerWidth > 900 ? 0 : 17, Math.min(cam.iw / (x1 - x0 + 4), cam.ih / (y1 - y0 + 4)))); cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2;
    const own = b.units.filter(u => u.side === b.human && u.i >= 0); if (innerWidth <= 900 && own.length) [cam.x, cam.y] = v.xy(own[0].i); cam.bound();
  }
  async battleOver(v) { const { b } = v, won = b.over.winner === b.human; await wait(700); if (won && clock.speed) snd('win'); await this.dialog({ title: won ? 'The field is yours' : 'The field is lost', html: `<p>${P.endText(this, b)}</p>`, buttons: [{ k: 1, t: 'Leave the field', c: 'main' }], must: true }); this.leaveField(); }
  // ---- the day
  async endDay(sure) {
    if (this.busy || this.s.side !== this.s.human || this.s.over) return; const n = this.s.orders[this.s.human]; if (!sure && n >= 3) { const k = await this.dialog({ title: 'End the day?', html: `<p>${n} orders are still unused. Troops that rest recover from fatigue, but unused orders are lost.</p>`, buttons: [{ k: 1, t: 'End the day', c: 'main' }, { k: 0, t: 'Go back' }] }); if (!k) return; }
    this.clear(); this.events = []; this.seenLog = this.s.log.length; this.events.push(...C.endPhase(this.camp, this.s)); await this.runAi();
  }
  async runAi() {
    const { camp, s } = this; this.busy = true; this.refresh(); $('#bar').classList.add('wait'); let t = performance.now(); if (s.side !== s.human && !s.over) await wait(250);
    while (!s.over && s.side !== s.human) {
      const o = aiStep(camp, s), r = apply(camp, s, o); if (performance.now() - t > 14) { await frame(); t = performance.now(); }
      if (r.march && r.march.path.length > 1) { const vis = h => this.seen.has(h); if (r.march.path.some(vis)) await this.map.march([r.u], r.march.path, vis); poke(); }
      if (r.battle) { await this.battle(); this.busy = true; this.refresh(); } if (r.end) this.events.push(...C.endPhase(camp, s)); if (this.s !== s) return;
    }
    this.busy = false; $('#bar').classList.remove('wait'); this.refresh(); if (this.checkOver()) return; this.morning = JSON.stringify(s); snd('drum'); this.log(true); this.toast(`${P.date(camp, s)}. ${P.weather(s)}`);
  }
  checkOver() { const { s } = this; if (!s?.over || this.ended === s) return !!s?.over; this.ended = s; this.busy = false; this.refresh(); snd(s.over.winner === s.human ? 'win' : 'lose'); this.dialog({ title: s.over.text, wide: true, scene: s.over.winner === s.human || !s.over.winner ? 'victory' : 'defeat', html: P.endHtml(this), buttons: [{ k: 'map', t: 'Look at the map' }, { k: 'title', t: 'Main menu', c: 'main' }] }).then(k => { if (k === 'title') this.title(); else { this.reveal = true; this.refresh(); } }); return true; }
  // ---- buttons
  async act(a, x, el) {
    const { s, camp } = this, us = s ? this.selected() : [], u = us[0];
    switch (a) {
      case 'title': if (s && !s.over && this.view) { const k = await this.dialog({ title: 'Leave this campaign?', html: '<p>Save first if you want to return to it.</p>', buttons: [{ k: 1, t: 'Leave', c: 'main' }, { k: 0, t: 'Stay' }] }); if (!k) return; } this.title(); break;
      case 'home': $('#title').innerHTML = P.titleHtml(); break; case 'new': this.setup(); break; case 'mod': this.set.mod = +x; this.set.human = Object.keys(this.mods[+x].d.factions)[0]; this.setup(); break; case 'side': this.set.human = x; this.setup(); break; case 'level': this.set.level = x; this.setup(); break;
      case 'start': this.reveal = false; this.tutor?.stop(); this.begin(this.mods[this.set.mod], this.set.human, this.set.level); break;
      case 'learn': this.reveal = false; this.learn(); break; case 'practice': this.reveal = false; practice(this); break;
      case 'load': this.file(t => this.load(t)); break; case 'import': this.file(t => this.importMod(t)); break; case 'export': this.save(this.mods[+x].text, `${this.mods[+x].d.id}.json`); break;
      case 'help': this.dialog({ title: 'Field manual', wide: true, html: P.helpHtml(this, x || 'start'), buttons: [{ k: 0, t: 'Close', c: 'main' }], tall: true }); break; case 'helptab': $('#dlg .body').innerHTML = P.helpHtml(this, x); $('#dlg .body').scrollTop = 0; break;
      case 'facts': this.dialog({ title: 'Historical facts', wide: true, html: P.factsHtml(this, x || 'story'), buttons: [{ k: 0, t: 'Close', c: 'main' }], tall: true }); break; case 'facttab': $('#dlg .body').innerHTML = P.factsHtml(this, x); $('#dlg .body').scrollTop = 0; break;
      case 'menu': { const k = await this.dialog({ title: 'Menu', html: P.menuHtml(this), buttons: [{ k: 0, t: 'Back to the game', c: 'main' }] }); break; }
      case 'save': this.save(JSON.stringify(s), `emperor-${camp.id}-day${s.turn + 1}.json`); this.closeDlg(); this.toast('Saved to your downloads. Load it from the main menu.'); break;
      case 'morning': if (this.morning) { this.closeDlg(); this.s = JSON.parse(this.morning); this.ended = null; this.busy = false; this.clear(); this.refresh(); this.toast('Back to this morning.'); } break;
      case 'sound': setSound(!soundOn()); el.textContent = soundOn() ? 'Sound on' : 'Sound off'; break; case 'speed': clock.speed = clock.speed === 1 ? 2.5 : clock.speed ? 0 : 1; document.querySelectorAll('[data-a=speed]').forEach(b => { b.textContent = P.speedName(); }); break;
      case 'ov': this.ov[x] = !this.ov[x]; this.bar(); poke(); this.tutor?.check(); break; case 'log': this.log(); break; case 'goto': { const h = +x; this.flyTo(...this.map.xy(h)); break; }
      case 'end': this.endDay(); break; case 'next': this.nextUnit(); break; case 'zoom': this.cam.zoom(+x); poke(); break; case 'fold': document.body.classList.toggle('folded'); break;
      case 'unit': { const id = x, w = C.unit(s, id); if (w.fixed) { this.sel.clear(); this.sel.add(id); } else { for (const k of us) if (k.fixed) this.sel.delete(k.id); this.sel.has(id) ? this.sel.delete(id) : this.sel.add(id); } this.refresh(); break; }
      case 'only': this.sel.clear(); this.sel.add(x); this.refresh(); break; case 'corps': this.pick(this.selHex, C.unitsAt(s, this.selHex, s.human).filter(k => k.corps === x && !k.fixed).map(k => k.id)); break; case 'all': this.pick(this.selHex, C.unitsAt(s, this.selHex, s.human).filter(k => !k.fixed).map(k => k.id)); break;
      case 'order': { let n = 0; for (const k of us) if (C.setOrder(camp, s, k, x)) n++; if (!n) this.toast('Not enough hours or orders left.'); else snd('drum'); this.refresh(); break; }
      case 'patrol': { const f = us.map(k => C.patrol(camp, s, k)).filter(Boolean).flat(); snd('hoof'); this.refresh(); this.toast(f.length ? `The patrols find ${f.length} enemy formation${f.length > 1 ? 's' : ''}.` : 'Patrols are out. They see two hexes further today.'); break; }
      case 'spy': this.mode = this.mode === 'spy' ? null : 'spy'; this.toast(this.mode ? 'Choose the place your agents should report on. They cover three hexes around it.' : ''); this.panel(); poke(); break; case 'depot': C.buildDepot(camp, s, u); this.refresh(); break;
      case 'bridge': { const r = C.bridgeWork(camp, s, us.find(k => k.used <= 8 && (!C.mounted(camp, k) || !s.blown[x])) || u, +x); this.toast({ blown: 'The bridge is down.', repaired: 'The bridge is passable again.', failed: 'The powder was damp. The bridge still stands.' }[r] || 'Not enough hours or orders left.'); if (r === 'blown') snd('cannon'); this.refresh(); break; }
      case 'attack': this.attackDlg(+x); break;
      case 'bbegin': this.bv.begin(); break; case 'bend': this.bv.endHour(); break; case 'bstaff': this.bv.staffHour(); break; case 'bform': this.bv.form(x); break; case 'bturn': this.bv.turn(+x); break; case 'bnext': this.bv.next(); break; case 'bgrid': this.bv.grid = !this.bv.grid; poke(); break;
      case 'bauto': if (await this.sure('Leave the rest to the staff?', 'Your staff will play both the remaining hours and your orders. You will see only the result.')) this.bv.resolve(); break; case 'bquit': if (await this.sure('Break off the battle?', 'You lose the field. An orderly retreat costs fewer men than a rout.')) this.bv.leave(); break;
      case 'dlg': this.answer(x); break; case 'tut': this.tutor?.next(); break; case 'tutx': this.tutor?.stop(); break;
    }
    this.tutor?.check();
  }
  sure(title, t) { return this.dialog({ title, html: `<p>${t}</p>`, buttons: [{ k: 1, t: 'Yes', c: 'main' }, { k: 0, t: 'No' }] }); }
  async learn() { const m = this.mods.find(x => x.d.tutorial) || this.mods[0]; this.tutor = new Tutor(this); this.tutor.on = true; await this.begin(m, Object.keys(m.d.factions)[0], 'easy', 4); this.tutor.start(); }
  nextUnit() { const { s, camp } = this; if (this.busy) return; const L = s.units.filter(u => u.side === s.human && !u.fixed && u.used < 1 && (!C.needsOrder(s, u) || s.orders[s.human] > 0)), H = [...new Set(L.map(u => u.hex))]; if (!H.length) return this.toast('Every formation has marched or no orders are left.'); const h = H[(H.indexOf(this.selHex) + 1) % H.length], f = L.find(u => u.hex === h); this.pick(h, L.filter(u => u.hex === h && u.corps === f.corps).map(u => u.id)); this.flyTo(...this.map.xy(h)); }
  key(e) {
    if (e.target.matches('input,textarea')) return; const k = e.key.toLowerCase(); if (this.dlg) { if (k === 'escape' && !this.dlg.must) this.answer(''); return; } if (!this.view || e.ctrlKey || e.metaKey) return; const c = this.cam, d = 60 / c.z, mv = { arrowleft: [-d, 0], arrowright: [d, 0], arrowup: [0, -d], arrowdown: [0, d] }[k]; if (mv) { c.x += mv[0]; c.y += mv[1]; c.bound(); poke(); e.preventDefault(); return; }
    if (k === '+' || k === '=') return this.act('zoom', '1.25'); if (k === '-') return this.act('zoom', '.8'); if (k === 'h') return this.act('help', ''); if (k === 'escape') { this.closePop(); if (this.bv) this.bv.select(null); else this.clearSel(); return; }
    if (this.bv) { const u = this.bv.sel; if (k === 'n') this.bv.next(); else if (k === 'q') this.bv.turn(-1); else if (k === 'e') this.bv.turn(1); else if (u && '1234'.includes(k)) { const f = P.formsOf(this.bv, u)[+k - 1]; if (f) this.bv.form(f); } else if (k === 'enter') this.act(this.b.phase === 'deploy' ? 'bbegin' : 'bend', ''); }
    else { const o = { s: 'supply', r: 'recon', g: 'grid', o: 'goals' }[k]; if (o) this.act('ov', o); else if (k === 'n') this.nextUnit(); else if (k === 'enter') this.endDay(); else if (k === 'l') this.log(); }
  }
  async flyTo(x, y) { const c = this.cam, a = c.x, b = c.y; await tween(320, p => { const q = p * p * (3 - 2 * p); c.x = a + (x - a) * q; c.y = b + (y - b) * q; c.bound(); }); }
  // ---- small windows
  bar() { if (this.bv) return this.battlePanel(); $('#bar').innerHTML = P.barHtml(this); if ($('#bar').offsetHeight !== this.cam.inset.t) this.layout(); }
  panel() { if (!this.bv) $('#panel').innerHTML = P.panelHtml(this); }
  battlePanel(t = null) { if (!this.bv) return; $('#bar').innerHTML = P.battleBar(this); $('#panel').innerHTML = P.battlePanel(this, t); this.tutor?.check(); }
  mapTip(i) { return P.mapTip(this, i); }
  tip(html, p) { const t = $('#tip'); if (!html || !p) { t.hidden = true; return; } t.hidden = false; t.innerHTML = html; const w = t.offsetWidth, h = t.offsetHeight, R = innerWidth - this.cam.inset.r; t.style.left = Math.max(6, p[0] + 18 + w > R ? p[0] - w - 14 : p[0] + 18) + 'px'; t.style.top = Math.max(this.cam.inset.t + 4, Math.min(innerHeight - h - 8, p[1] + 16)) + 'px'; }
  pop(p, items) { const el = $('#pop'); el.innerHTML = items.map((x, i) => `<button data-i="${i}">${x.t}</button>`).join(''); el.hidden = false; el.onclick = e => { const b = e.target.closest('button'); if (!b) return; el.hidden = true; items[+b.dataset.i].f(); }; el.style.left = Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, p[0] - el.offsetWidth / 2)) + 'px'; el.style.top = Math.max(8, Math.min(innerHeight - el.offsetHeight - 8, p[1] + 18)) + 'px'; this.popT = performance.now(); }
  closePop() { if (performance.now() - (this.popT || 0) > 250) $('#pop').hidden = true; }
  toast(t) { const el = $('#toast'); clearTimeout(this.tt); el.textContent = t; el.classList.toggle('on', !!t); this.tt = setTimeout(() => el.classList.remove('on'), 4600); }
  log(open) { const el = $('#log'); if (open || el.hidden) { el.innerHTML = P.logHtml(this); el.hidden = false; } else el.hidden = true; }
  dialog({ title, html, buttons, wide, tall, scene, must, mount }) { this.closeDlg(); this.tip(''); $('#toast').classList.remove('on'); return new Promise(ok => { this.dlg = { ok, must }; const el = $('#dlg'); el.innerHTML = `<div class="sheet${wide ? ' wide' : ''}${tall ? ' tall' : ''}" role="dialog" aria-modal="true" aria-label="${P.esc(title)}">${scene ? `<div class="scene ${scene}"></div>` : ''}<h2>${P.esc(title)}</h2><div class="body">${html}</div><footer>${buttons.map((b, i) => `<button class="${b.c || ''}" data-k="${b.k}" data-a="dlg:${b.k ?? ''}">${b.t}</button>`).join('')}</footer></div>`; el.hidden = false; mount?.(el); el.querySelector('footer .main')?.focus({ preventScroll: true }); }); }
  answer(v) { const d = this.dlg; if (!d) return; this.dlg = null; $('#dlg').hidden = true; $('#dlg').innerHTML = ''; d.ok(v === '' || v === '0' || v === 'null' ? 0 : v); }
  closeDlg() { if (this.dlg) this.answer(''); }
  // ---- files
  save(text, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  file(f) { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { if (i.files[0]) f(await i.files[0].text()); }; i.click(); }
  async load(t) {
    let s; try { s = JSON.parse(t); } catch { return this.bad(['The file is not valid JSON.']); } if (s.format === 'emperor-campaign') return this.importMod(t); if (s.format !== 'emperor-save' || s.version !== 1) return this.bad(['This is not a saved game.']);
    const m = this.mods.find(x => x.d.id === s.campaign); if (!m) return this.bad([`This game belongs to the campaign “${s.campaign}”. Import that campaign first.`]); this.reveal = false; this.ended = null; this.tutor?.stop(); this.enter(await prepare(JSON.parse(m.text)), s); this.morning = t; if (s.side !== s.human) this.runAi(); else this.toast(`${P.date(this.camp, s)}. Game loaded.`);
  }
  importMod(t) { let d; try { d = JSON.parse(t); } catch (e) { return this.bad(['The file is not valid JSON: ' + e.message]); } if (d.format === 'emperor-save') return this.load(t); const e = validate(d); if (e.length) return this.bad(e); const i = this.mods.findIndex(m => m.d.id === d.id), m = { text: t, d }; if (i >= 0) this.mods[i] = m; else this.mods.push(m); this.set = { ...this.set, mod: i >= 0 ? i : this.mods.length - 1, human: Object.keys(d.factions)[0] }; this.setup(); this.toast(`“${d.title}” is ready to play.`); return true; }
  bad(list) { this.dialog({ title: 'This file cannot be used', html: `<ul>${list.map(x => `<li>${P.esc(x)}</li>`).join('')}</ul>`, buttons: [{ k: 0, t: 'Close', c: 'main' }] }); }
}
const app = new App(); app.start(); window.game = app;
// hooks for automated play tests
window.render_game_to_text = () => { const { s, b } = app; if (b) return JSON.stringify({ mode: 'battle', phase: b.phase, hour: b.hour, turn: b.turn, human: b.human, busy: app.bv.busy, over: b.over, selected: app.bv.sel?.id ?? null, units: b.units.filter(u => u.i >= 0 && app.bv.seen(u)).map(u => ({ id: u.id, side: u.side, n: u.n, m: u.m, f: u.f, st: u.st, c: Math.round(u.c), cell: u.i, mp: u.mp })) }); if (!s) return JSON.stringify({ mode: 'title' }); return JSON.stringify({ mode: 'map', campaign: s.campaign, turn: s.turn, side: s.side, human: s.human, busy: app.busy, orders: s.orders, score: C.score(app.camp, s), over: s.over, selected: [...app.sel], units: s.units.filter(u => u.side === s.human).map(u => ({ id: u.id, hex: u.hex, men: C.men(u), used: u.used, order: u.order })), enemy: s.intel[s.human] }); };
window.advanceTime = ms => { for (let t = 0; t < ms; t += 16) { tick(16); app.view?.step?.(16); } app.draw(); };
