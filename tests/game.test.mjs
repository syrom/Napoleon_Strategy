import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate } from '../src/core/campaign-data.js';
import * as C from '../src/core/campaign.js';
import * as B from '../src/core/battle.js';
import { supplyMap } from '../src/core/supply.js';
import { seenHexes, knownIds } from '../src/core/recon.js';
import { CAMP } from '../src/core/rules.js';
import { load, play } from '../tools/simulate.mjs';

const JENA = 'campaigns/jena-1806/campaign.json', DRILL = 'campaigns/drill/campaign.json', LEIPZIG = 'campaigns/leipzig-1813/campaign.json';
const jena = await load(JENA), drill = await load(DRILL), leipzig = await load(LEIPZIG);
const start = (camp, o = {}) => C.newGame(camp, { human: 'fr', level: 'normal', seed: 7, ...o });
/** A drill battle whose first units serve as test pieces on open ground. */
function field() {
  const s = start(drill), hex = drill.town.lindenau.hex, at = drill.map.grid.nb(hex, 3);
  for (const u of s.units) if (u.id === 'A' || u.id === 'C') { u.hex = at; u.order = 'B'; } else if (u.id === 'D') { u.hex = hex; u.order = 'B'; }
  s.weather = { fog: 0, rain: false }; s.orders.fr = 9; assert.ok(C.attack(drill, s, hex, ['A', 'C'])); return C.openBattle(drill, s);
}
function duel(b, a, d) { // place two units next to each other on open, level ground, defender facing the attacker
  for (const u of b.units) u.i = -1;
  for (let i = 0; i < B.BG.n; i++) { const j = B.BG.nb(i, 0); if (j < 0 || b.cover[i] !== '.' || b.cover[j] !== '.' || b.lvl[i] !== b.lvl[j]) continue; a.i = i; d.i = j; a.d = 0; d.d = 3; return; }
  throw new Error('no open ground');
}

test('all campaign modules pass validation', () => { for (const f of [JENA, DRILL, LEIPZIG]) assert.deepEqual(validate(JSON.parse(readFileSync(f))), []); });
test('a broken module is refused with readable reasons', () => { const d = JSON.parse(readFileSync(DRILL)); delete d.formations; d.map.towns[0].hex = 1e6; const e = validate(d); assert.ok(e.length >= 2); assert.ok(e.every(x => typeof x === 'string')); });
test('core contains no campaign names', () => { for (const f of ['campaign', 'campaign-ai', 'battle', 'battle-ai', 'battlefield', 'supply', 'recon', 'rules']) assert.doesNotMatch(readFileSync(`src/core/${f}.js`, 'utf8'), /Jena|Erfurt|Davout|Napoleon|Brunswick|Leipzig|Dresden|Blücher/); });

test('cavalry outmarches infantry, battle order is slower than march order', () => {
  const s = start(jena), inf = s.units.find(u => u.side === 'fr' && !u.fixed && !C.mounted(jena, u)), cost = u => [...C.reach(jena, s, u).values()].length;
  const column = cost(inf); inf.order = 'B'; assert.ok(cost(inf) < column);
  const cav = s.units.find(u => u.side === 'fr' && C.mounted(jena, u)); cav.hex = inf.hex; inf.order = 'M'; assert.ok(cost(cav) > column);
});
test('forming battle order costs hours', () => { const s = start(jena), u = s.units.find(x => x.side === 'fr' && !x.fixed && !C.mounted(jena, x)); assert.notEqual(u.order, 'B'); const h = u.used; assert.ok(C.setOrder(jena, s, u, 'B')); assert.equal(u.used - h, jena.factions.fr.deployHours); });
test('mountains take longer than plains, rivers without bridge cost hours', () => {
  const s = start(jena), u = s.units.find(x => x.side === 'fr' && !x.fixed && !C.mounted(jena, x)), G = jena.map.grid, T = jena.map.terrain; s.weather = { fog: 0, rain: false }; let p = [], m = [];
  const roads = new Set(jena.map.roads.map(([a, b]) => Math.min(a, b) + ',' + Math.max(a, b)));
  for (let i = 0; i < G.n; i++) for (let k = 0; k < 6; k++) { const j = G.nb(i, k); if (j < 0 || roads.has(Math.min(i, j) + ',' + Math.max(i, j))) continue; const h = C.stepHours(jena, s, u, i, j); if (Number.isFinite(h)) (T[j] === 'p' ? p : T[j] === 'm' ? m : []).push(h); }
  assert.ok(Math.min(...m) > Math.min(...p)); assert.ok(Math.max(...p) >= Math.min(...p) + 5);
});

test('an enemy fortress closes the hexes around it until it is masked', () => {
  const s = start(drill), t = drill.town.eckstein, G = drill.map.grid, ring = G.within(t.hex, 1).filter(i => i !== t.hex); for (const u of s.units) if (u.side === 'pr' && !u.fixed) u.hex = drill.town.nordhof.hex;
  const open = () => { const m = supplyMap(drill, s, 'fr'); return ring.filter(i => m.has(i)).length; }; const before = open();
  const a = s.units.find(u => u.id === 'A'), side = ring.find(i => G.dist(i, drill.town.suedheim.hex) === Math.min(...ring.map(j => G.dist(j, drill.town.suedheim.hex)))); assert.ok(C.men(a) >= CAMP.maskMen); a.hex = side; assert.ok(open() > before, `${before} -> ${open()}`);
});
test('fog of war: the player starts without knowing distant enemies', () => { const s = start(jena), known = knownIds(s, 'fr'), foes = s.units.filter(u => u.side === 'pr' && !u.fixed); assert.ok(foes.some(u => !known.has(u.id))); assert.ok(seenHexes(jena, s, 'fr').size < jena.map.grid.n / 2); });
test('patrols extend the view', () => { const s = start(jena), u = s.units.find(x => x.side === 'fr' && C.isLight(jena, x) >= 350 && !x.fixed), n = seenHexes(jena, s, 'fr').size; assert.ok(C.patrol(jena, s, u)); assert.ok(seenHexes(jena, s, 'fr').size > n); });

/** A French battery with enemy infantry and cavalry as targets on a flat, empty field. */
function battery(horse) {
  const b = field(), pick = (side, a) => b.units.find(u => u.side === side && B.arm(b, u) === a), gun = pick('fr', 'art'), foe = pick('pr', 'inf'), cav = pick('pr', 'cav') || pick('fr', 'cav');
  b.types = structuredClone(b.types); b.types[gun.t].traits = horse ? ['horse'] : []; b.cover.fill('.'); b.lvl.fill(0); b.river.fill(0); b.bridge.fill(0); b.rain = false; b.fogUntil = 0; b.phase = 'fight'; b.turn = 'fr';
  for (const u of b.units) u.i = -1; Object.assign(gun, { i: B.BG.at(12, 10), d: 1, f: 'unl', st: 'ok', c: 100, g: 8, acted: false }); Object.assign(foe, { st: 'ok', c: 100, m: 1500, m0: 1500 }); return { b, gun, foe, horse: cav };
}

test('stone, scissors, paper: cavalry beats line, square beats cavalry, guns beat squares', () => {
  const b = field(), cav = b.units.find(u => B.arm(b, u) === 'cav' && u.side === 'fr'), foe = b.units.find(u => B.arm(b, u) === 'inf' && u.side === 'pr'), gun = b.units.find(u => B.arm(b, u) === 'art' && u.side === 'fr');
  duel(b, cav, foe); cav.f = 'chg'; cav.mp = 6; foe.m = foe.m0 = 1000; foe.f = 'line'; const line = B.odds(b, cav, foe); foe.f = 'sq'; const sq = B.odds(b, cav, foe); const val = o => typeof o === 'number' ? o : o.r ?? o.ratio; assert.ok(val(line) > val(sq) * 2, `${JSON.stringify(line)} ${JSON.stringify(sq)}`); assert.ok(val(sq) < 1);
  duel(b, gun, foe); gun.f = 'unl'; foe.m = foe.m0 = 2000; /* large enough to stay below the cap of 30% an hour */ const hit = f => { foe.f = f; const e = B.fireEstimate(b, gun, foe); return typeof e === 'number' ? e : e.loss ?? e.n; }; assert.ok(hit('sq') > hit('line') * 1.5);
});
test('guns may move, unlimber and fire in one hour', () => {
  for (const [horse, far] of [[false, 2], [true, 5]]) {
    const { b, gun, foe } = battery(horse); gun.f = 'lim'; gun.i = B.BG.at(4, 10); foe.i = B.BG.at(4 + far + 2, 10); foe.f = 'line'; gun.mp = B.maxMp(b, gun);
    B.move(b, gun, B.BG.at(4 + far, 10)); assert.equal(gun.i, B.BG.at(4 + far, 10)); assert.equal(B.setForm(b, gun, 'unl').length, 1); assert.ok(B.canFire(b, gun)); const m = foe.m; B.fire(b, gun, foe); assert.ok(foe.m < m); assert.ok(!B.canFire(b, gun));
  }
  const { b, gun } = battery(false); gun.f = 'lim'; gun.i = B.BG.at(4, 10); gun.mp = B.maxMp(b, gun); B.move(b, gun, B.BG.at(7, 10)); assert.equal(B.setForm(b, gun, 'unl').length, 0, 'three hexes leave no time to unlimber');
});
test('a battery defends itself: front above flank, infantry above cavalry, nothing when limbered', () => {
  const { b, gun, foe, horse } = battery(false), front = B.BG.nb(gun.i, gun.d), rear = B.BG.nb(gun.i, (gun.d + 3) % 6), f = B.closingFire(b, gun, foe, front);
  assert.ok(f > 0); assert.ok(Math.abs(B.closingFire(b, gun, foe, rear) / f - .5) < 1e-9); assert.ok(Math.abs(B.closingFire(b, gun, horse, front) / f - .5) < 1e-9); assert.ok(Math.abs(B.closingFire(b, gun, horse, rear) / f - .25) < 1e-9);
  gun.f = 'lim'; assert.equal(B.closingFire(b, gun, foe, front), 0); gun.f = 'unl'; gun.st = 'rout'; assert.equal(B.closingFire(b, gun, foe, front), 0);
  gun.st = 'ok'; foe.i = front; foe.f = 'att'; foe.mp = 3; foe.acted = false; const m = foe.m, e = B.assault(b, foe, gun).find(x => x.e === 'melee'); assert.ok(e.canister > 0); assert.ok(foe.m <= m - e.canister);
});
test('troops in battle order may be placed before the first shot', () => { const b = field(), u = b.units.find(x => x.side === 'fr' && x.ready && x.i >= 0); assert.equal(b.phase, 'deploy'); const to = [...B.deployCells(b, u)].find(i => i !== u.i && !B.unitAt(b, i)); assert.ok(B.deployTo(b, u, to)); assert.equal(u.i, to); });

test('a saved game continues exactly like the original', () => {
  const a = start(jena), run = s => { for (let i = 0; i < 2; i++) C.endPhase(jena, s); return JSON.stringify(s); }, copy = JSON.parse(JSON.stringify(a)); assert.equal(run(copy), run(a));
});
test('the same seed gives the same campaign', () => { const a = play(drill, 5).s, b = play(drill, 5).s; assert.equal(JSON.stringify(a.over), JSON.stringify(b.over)); });
test('a whole campaign reaches a verdict on every level and for both sides', () => { for (const level of ['easy', 'normal', 'hard']) for (const human of ['fr', 'pr']) { const { s } = play(drill, 3, level, human); assert.ok(s.over?.text); assert.ok(s.units.every(u => C.men(u) >= 0)); } });
test('the 1806 campaign runs to its end', () => { const { s } = play(jena, 11); assert.ok(s.over); assert.ok(s.battles.length > 3); });

test('the 1813 campaign runs to its end', () => { const { s } = play(leipzig, 11); assert.ok(s.over); assert.ok(s.battles.length > 20); });
test('the 1813 order of battle and plans are sound', () => {
  const sprites = JSON.parse(readFileSync('src/ui/assets/sprites.json')), F = leipzig.formations; for (const [k, t] of Object.entries(leipzig.troopTypes)) { assert.ok(sprites[t.sprite], k); if (t.iconic) assert.ok(t.src.length && t.src.every(u => /^https?:/.test(u)), k); }
  for (const side of ['fr', 'pr']) { const corps = new Set(F.filter(f => f.side === side && !f.fixed).map(f => f.corps)), plan = leipzig.ai[side].plan; assert.deepEqual([...corps].filter(c => !plan[c]), [], 'corps without a plan'); for (const [c, L] of Object.entries(plan)) { assert.ok(corps.has(c), c); for (const e of L) assert.ok(leipzig.town[Array.isArray(e) ? e[1] : e], `${c}: ${e}`); } }
  const H = leipzig.history; assert.ok([...H.articles.flatMap(a => a.src), ...H.days.map(d => d[2]), ...H.leaders.map(l => l[3])].every(u => /^https?:/.test(u))); for (const d of H.days) assert.ok(d[0] >= '1813-08-16' && d[0] <= '1813-10-19');
  const men = side => F.filter(f => f.side === side).flatMap(f => f.els).reduce((n, e) => n + e.m, 0); assert.ok(Math.abs(men('fr') - 403000) < 5000); assert.ok(Math.abs(men('pr') - 548000) < 5000);
});
test('in 1813 the great rivers are barred except at bridges, and every town can be reached', () => {
  const s = start(leipzig), G = leipzig.map.grid, seen = new Set([leipzig.town.leipzig.hex]), q = [...seen], u = { order: 'M', els: [{ t: 'fl', m: 1000 }] }; for (const h of q) for (const j of G.neighbors(h)) if (!seen.has(j) && Number.isFinite(C.stepHours(leipzig, s, u, h, j, false))) { seen.add(j); q.push(j); }
  assert.deepEqual(leipzig.map.towns.filter(t => !seen.has(t.hex)).map(t => t.id), []);
});

test('each side may have a victory table of its own', () => {
  const camp = { ...drill, victory: { ...drill.victory, sides: { pr: [[80, 'lost'], [60, 'drawn'], [-999, 'held']] } } }, at = human => { const s = start(camp); s.human = human; return C.verdict(camp, s); }, total = C.score(camp, start(camp)).total; assert.ok(total < 55);
  const own = drill.victory.levels; camp.victory.sides.pr = [[total + 1, 'lost'], [total, 'drawn'], [-999, 'held']];
  assert.deepEqual([at('pr').text, at('pr').side], ['drawn', null]); assert.equal(at('fr').text, own[2][1]); assert.equal(at(null).text, own[2][1]);
  camp.victory.sides.pr = [[total, 'lost'], [total - 5, 'drawn'], [-999, 'held']]; assert.equal(at('pr').side, 'fr');
});
test('the victory table never changes the course of a campaign', () => {
  const other = { ...drill, victory: { ...drill.victory, sides: { pr: [[5, 'lost'], [-999, 'held']] } } }, strip = s => { const c = JSON.parse(JSON.stringify(s)); delete c.over.text; delete c.over.winner; return JSON.stringify(c); };
  assert.equal(strip(play(drill, 9, 'normal', 'pr').s), strip(play(other, 9, 'normal', 'pr').s));
});
test('a campaign may set the share at which a field army has ceased to exist', () => {
  assert.equal(C.collapseShare(drill), .18); assert.equal(C.collapseShare(leipzig), .1);
  const at = collapse => { const camp = { ...drill, victory: { ...drill.victory, collapse } }, s = start(camp); for (const u of s.units) if (u.side === 'pr') for (const e of u.els) e.m = Math.round(e.m * .15); s.side = camp.map.sides.at(-1); C.endPhase(camp, s); C.endPhase(camp, s); return s.over?.how; };
  assert.equal(at(.18), 'destroyed'); assert.notEqual(at(.05), 'destroyed');
});
test('the check finds faulty victory tables', () => {
  const raw = JSON.parse(readFileSync(new URL('../campaigns/drill/campaign.json', import.meta.url))), bad = v => validate({ ...raw, victory: { ...raw.victory, ...v } }); const n = validate(raw).length;
  assert.equal(n, 0); assert.ok(bad({ sides: { xx: raw.victory.levels } }).length); assert.ok(bad({ sides: { pr: [[10, 'a'], [20, 'b']] } }).length); assert.ok(bad({ levels: [] }).length); assert.ok(bad({ collapse: 2 }).length); assert.equal(bad({ sides: { pr: raw.victory.levels } }).length, 0);
});

test('a module may set its own values for a difficulty level', async () => {
  const { skill, DIFFICULTY } = await import('../src/core/rules.js'), f = { difficulty: { hard: { combat: 1.3 } } };
  assert.equal(skill(f, 'hard').combat, 1.3); assert.equal(skill(f, 'hard').orders, DIFFICULTY.hard.orders); assert.equal(skill(f, 'easy').combat, DIFFICULTY.easy.combat); assert.equal(skill({}, 'hard').combat, DIFFICULTY.hard.combat);
});
