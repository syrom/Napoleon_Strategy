// Step-by-step lessons on the drill campaign. Every step can be skipped, so a lesson can never get stuck.
import * as C from '../core/campaign.js';
import * as B from '../core/battle.js';
import { prepare } from '../core/campaign-data.js';
import { clock } from './canvas.js';
const town = (a, id) => a.camp.town[id].hex, unit = (a, id) => C.unit(a.s, id);
const MAP = [
  { t: 'Your command', h: 'Blue is yours: two divisions and a cavalry brigade. The White Army holds Lindenau, beyond the river. Drag to move the map, use the wheel or pinch to zoom.', mark: a => null },
  { t: 'Select the cavalry', h: 'Click the Cavalry Brigade at Kreuzhof. Its hussars are your eyes.', mark: a => unit(a, 'C')?.hex, ok: a => a.sel.has('C') },
  { t: 'March', h: 'Light hexes are a normal day’s march, orange ones a forced march that tires the men. Click Altbrück, the village at the bridge.', mark: a => town(a, 'brueckenau'), ok: a => unit(a, 'C')?.hex === town(a, 'brueckenau') },
  { t: 'Patrol', h: 'Press “Send out patrols”. Light cavalry then sees five hexes instead of three. The dark veil is country you cannot see.', el: '[data-a=patrol]', ok: a => unit(a, 'C')?.patrol || a.s.turn > 0 },
  { t: 'Supply', h: 'Switch on “Supply” at the top. Green hexes can be reached by your wagons, and the moving dashes show the routes your troops live on.', el: '[data-a="ov:supply"]', ok: a => a.ov.supply },
  { t: 'The fortress', h: 'The red hatching around Eckstein marks hexes closed to your wagons. An unconquered fortress does that until 2,500 of your men stand beside it.', mark: a => town(a, 'eckstein') },
  { t: 'Bring up the infantry', h: 'Select the 1st Division and march it to Altbrück too. Infantry is slower, but it holds ground.', mark: a => unit(a, 'A')?.hex, ok: a => a.camp.map.grid.dist(unit(a, 'A').hex, town(a, 'brueckenau')) <= 1 },
  { t: 'End the day', h: 'Move the 2nd Division if you like. Then press “End the day”. The enemy moves, and at night everyone eats and rests.', el: '[data-a=end]', ok: a => a.s.turn > 0 },
  { t: 'Battle order', h: 'Troops in march column reach a battle piece by piece. Select the 1st Division and press “Form battle order” when the enemy is near. It costs two hours, but the division then fights as a whole.', el: '[data-a="order:B"]', ok: a => a.s.units.some(u => u.side === a.s.human && !u.fixed && u.order === 'B') || a.s.battles.length },
  { t: 'Attack', h: 'When your selected troops stand next to an enemy, he gets a red ring. Click him, choose who attacks and give battle. Until then keep marching towards Lindenau.', mark: a => [...(a.attackable || [])][0], ok: a => a.s.battles.length > 0 },
  { t: 'You are ready', h: 'Finish this exercise if you like: 55 points win it, and Lindenau alone brings 30. The manual (H) explains every rule. The second tutorial in the main menu covers the battlefield.' },
];
const FIELD = [
  { t: 'The battlefield', h: 'Blue attacks, White holds the village. One hex is 360 metres, one turn is an hour. Flags mark the ground that counts when night falls.' },
  { t: 'Placing troops', h: 'Your division arrived in battle order, so you may move each unit up to three hexes and choose its formation. Then press “Begin the battle”.', el: '[data-a=bbegin]', ok: a => a.b?.phase === 'fight' },
  { t: 'Pick a regiment', h: 'Click one of your infantry regiments. The wedge on its base shows where it faces.', ok: a => a.bv?.sel && B.arm(a.b, a.bv.sel) === 'inf' },
  { t: 'Formations', h: 'Attack column moves fast and hits hard. Line fires with every musket. Square stops cavalry, but guns tear it apart. Changing costs movement.' },
  { t: 'March', h: 'Click a light hex to move towards the village. Avoid ending a move in front of enemy guns.', ok: a => a.b?.units.some(u => u.side === a.b.human && u.moved) },
  { t: 'Guns', h: 'Select your battery. It must be unlimbered to fire, and then it cannot move. Bring it to within three hexes of the enemy first, in the open or on a height. Foot guns can move two hexes, unlimber and still fire in the same hour, horse guns five. Never leave guns limbered near the enemy.' },
  { t: 'End the hour', h: 'When every unit has done its work, press “End the hour”. The enemy answers.', el: '[data-a=bend]', ok: a => a.b && a.b.hour > a.b.start },
  { t: 'Fire or charge', h: 'Enemies ringed in red are within reach of the selected unit. Point at one to see the odds. Shake him by fire first, then send in the columns. Keep the cavalry for units that have left their square or lost their order.', ok: a => a.b && a.b.loss[B.other(a.b, a.b.human)] > 0 },
  { t: 'Morale', h: 'The bars at the top show how close each army is to breaking. Break the enemy, or hold more flags at dusk. If you want to see how the staff does it, press “Staff commands this hour”.' },
];
export class Tutor {
  constructor(app) { this.app = app; this.i = 0; this.steps = MAP; this.on = false; this.el = document.querySelector('#tut'); }
  start(steps = MAP) { this.on = true; this.steps = steps; this.i = 0; this.app.layout(); if (this.app.bv) this.app.frame(this.app.bv, this.app.b); this.show(); }
  battle() { if (this.on && this.steps === MAP) this.el.hidden = true; }
  show() { const { app } = this, s = this.steps[this.i]; document.querySelector('.glow')?.classList.remove('glow'); if (!s) return this.stop(); this.el.hidden = false; this.el.innerHTML = `<h3>${s.t}</h3><p>${s.h}</p><footer><span>${this.i + 1} of ${this.steps.length}</span><button data-a="tutx">Leave the lesson</button><button class="main" data-a="tut">${this.i === this.steps.length - 1 ? 'Finish' : s.ok ? 'Skip' : 'Next'}</button></footer>`; this.point(); }
  point() { const s = this.steps[this.i], { app } = this; if (!s || !this.on) return; app.mark = !app.bv && s.mark ? s.mark(app) ?? null : null; document.querySelectorAll('.glow').forEach(e => e.classList.remove('glow')); if (s.el) document.querySelector(s.el)?.classList.add('glow'); clock.dirty = true; }
  check() { if (!this.on) return; const s = this.steps[this.i], { app } = this; if (this.steps === MAP && app.bv) return; if (this.steps === MAP) this.el.hidden = !!app.dlg; if (!this.wait && s?.ok && (this.steps === FIELD || app.s) && s.ok(app)) { this.wait = true; setTimeout(() => { this.wait = false; this.i++; if (this.on) this.show(); }, 350); return; } this.point(); }
  next() { this.i++; this.show(); }
  stop() { const was = this.on; this.on = false; this.el.hidden = true; this.app.mark = null; if (was) this.app.layout(); document.querySelectorAll('.glow').forEach(e => e.classList.remove('glow')); }
}
export async function practice(app) { // one division against another, without a campaign around it
  const m = app.mods.find(x => x.d.tutorial); if (!m) return; const camp = await prepare(JSON.parse(m.text)), s = C.newGame(camp, { human: 'fr', level: 'easy', seed: 11 }), hex = camp.town.lindenau.hex, G = camp.map.grid, at = G.nb(hex, 3);
  for (const u of s.units) { if (u.id === 'A' || u.id === 'C') { u.hex = at; u.order = 'B'; } else if (u.id === 'B') u.hex = camp.town.suedheim.hex; else if (u.id === 'D') { u.hex = hex; u.order = 'B'; } else if (!u.fixed) u.hex = camp.town.eckstein.hex; } s.weather = { fog: 0, rain: false };
  app.camp = camp; app.s = s; app.map = null; s.orders.fr = 9; C.attack(camp, s, hex, ['A', 'C']); app.tutor?.stop(); const T = app.tutor = new Tutor(app), b = C.openBattle(camp, s); const p = app.fight(b); T.start(FIELD); await p; T.stop(); app.title();
}
