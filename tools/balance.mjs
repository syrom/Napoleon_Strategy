// Balance series: node tools/balance.mjs <none|side> <easy|normal|hard> <games> [first seed] [campaign.json]. The named side plays by the computer in the player's place.
// 'none' gives both sides the computer's own level. Seeds start at 5000 unless given, so a series can be repeated. -c adds the course of the mean every fifth day.
import { load, play } from './simulate.mjs';
const [h, l, n, base = 5000, file = 'campaigns/jena-1806/campaign.json'] = process.argv.slice(2).filter(a => a !== '-c'), camp = await load(file), T = [], K = {}, D = {}, days = [];
for (let g = 0; g < +n; g++) {
  const { s } = play(camp, +base + g, l, h === 'none' ? null : h, t => { const m = t.match(/^-- day (\d+) .*"total":(-?\d+).*men (\d+) \/ (\d+)/); if (m && m[1] % 5 === 0) (D[m[1]] ||= []).push([+m[2], +m[3], +m[4]]); });
  T.push(s.over.total); days.push(s.turn); K[s.over.text] = (K[s.over.text] || 0) + 1;
}
if (process.argv.includes('-c')) for (const [d, r] of Object.entries(D)) console.log(`day ${d}: games ${r.length}, score / men per side`, [0, 1, 2].map(i => Math.round(r.reduce((a, x) => a + x[i], 0) / r.length)).join(' '));
T.sort((a, b) => a - b); console.log(h, l, 'n', T.length, 'mean', Math.round(T.reduce((a, b) => a + b) / T.length), 'median', T[T.length >> 1], 'range', T[0], T.at(-1), 'days', Math.min(...days), Math.max(...days), JSON.stringify(K));
