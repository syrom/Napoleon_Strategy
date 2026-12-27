// Plays whole campaigns, computer against computer.  node tools/simulate.mjs [campaign.json] [games] [-v]
import { readFileSync } from 'node:fs';
import { prepare } from '../src/core/campaign-data.js';
import * as C from '../src/core/campaign.js';
import { aiStep, apply, wantsEvade } from '../src/core/campaign-ai.js';
import { autoResolve } from '../src/core/battle-ai.js';
const [file = 'campaigns/jena-1806/campaign.json', games = '3'] = process.argv.slice(2).filter(a => a[0] !== '-'), v = process.argv.includes('-v');
export async function load(f) { return prepare(JSON.parse(readFileSync(f))); }
export function play(camp, seed, level = 'normal', human = null, log = () => {}) {
  const s = C.newGame(camp, { human, level, seed }); let n = 0, bt = 0;
  while (!s.over && n++ < 20000) {
    const o = aiStep(camp, s), r = apply(camp, s, o);
    if (r.end) { const t = s.turn; for (const e of C.endPhase(camp, s)) if (e.e === 'siege') log(`  siege ${e.town} ${e.n}`); if (s.turn !== t) log(`-- day ${s.turn} ${C.dateOf(camp, s).toISOString().slice(5, 10)} score ${JSON.stringify(C.score(camp, s))} men ${camp.map.sides.map(x => C.fieldMen(s, x)).join(' / ')}`); }
    if (r.battle) { if (wantsEvade(camp, s)) { const e = C.evade(camp, s); log(`  evade at ${s.log.at(-1).text}`); continue; } const t = performance.now(), b = autoResolve(C.openBattle(camp, s)); bt += performance.now() - t; const w = C.closeBattle(camp, s, b); log(`  ${w.place} ${w.hour}-${w.end}h ${w.how} winner ${w.winner} men ${JSON.stringify(w.men)} loss ${JSON.stringify(w.loss)}${w.trapped ? ' TRAPPED' : ''}`); }
  }
  return { s, n, bt };
}
if (process.argv[1]?.endsWith('simulate.mjs')) {
  const camp = await load(file); let sum = {};
  for (let g = 0; g < +games; g++) { const t = performance.now(), { s, n, bt } = play(camp, 1000 + g, 'normal', null, v ? console.log : undefined); sum[s.over?.text] = (sum[s.over?.text] || 0) + 1; console.log(`game ${g}: day ${s.turn} ${s.over?.how} ${JSON.stringify(s.over)} battles ${s.battles.length} dead ${JSON.stringify(s.dead)} strag ${JSON.stringify(s.strag)} steps ${n} ${(performance.now() - t | 0)} ms (battles ${bt | 0})`); }
  console.log(sum);
}
