// Balance series: node tools/balance.mjs <none|side> <easy|normal|hard> <games> [first seed]. The named side plays by the computer in the player's place.
// 'none' gives both sides the computer's own level. Seeds start at 5000 unless given, so a series can be repeated.
import { load, play } from './simulate.mjs';
const [h, l, n, base = 5000] = process.argv.slice(2), camp = await load('campaigns/jena-1806/campaign.json'), T = [], K = {};
for (let g = 0; g < +n; g++) { const { s } = play(camp, +base + g, l, h === 'none' ? null : h); T.push(s.over.total); K[s.over.text] = (K[s.over.text] || 0) + 1; }
T.sort((a, b) => a - b); console.log(h, l, 'n', T.length, 'mean', Math.round(T.reduce((a, b) => a + b) / T.length), 'median', T[T.length >> 1], 'range', T[0], T.at(-1), JSON.stringify(K));
