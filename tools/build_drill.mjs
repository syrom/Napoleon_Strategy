// A small fictional exercise: used by the tutorial and as the smallest complete example of the campaign format.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const cols = 14, rows = 11, at = (c, r) => r * cols + c;
const terrain = ['pppphhhkkkphpp', 'pphppphkkphhpp', 'pppppppwpppppp', 'phppppppppwwpp', 'hhppwwppppwwpp', 'kkhpwwpppppphh', 'kkhppppppphhkk', 'hhpppphppphkkk', 'ppppphhpppphhh', 'pppwwhpppppppp', 'pppwwppppppppp'].join('');
const line = pts => pts.slice(1).map((p, i) => [at(...pts[i]), at(...p)]);
const roads = [...line([[2, 9], [3, 8], [3, 7], [4, 6], [5, 5], [6, 4], [7, 3], [7, 2], [8, 1]]), ...line([[3, 7], [4, 7], [5, 7], [6, 6], [7, 5], [8, 4], [9, 3], [9, 2], [8, 1]]), ...line([[7, 5], [8, 5], [9, 5], [10, 4], [11, 4]]), ...line([[6, 4], [7, 5]])];
// the Linde runs from west to east between rows 4 and 5
const riverSides = []; for (let c = 0; c < cols; c++) { riverSides.push([at(c, 4), 2, 2], [at(c, 4), 3, 2]); }
const bridges = [[at(5, 5), at(6, 4)], [at(7, 5), at(8, 4)], [at(9, 5), at(10, 4)]];
const jena = JSON.parse(readFileSync(new URL('../campaigns/jena-1806/campaign.json', import.meta.url))), pickT = k => { const { text, strong, weak, src, iconic, ...t } = jena.troopTypes[k]; return t; };
const types = Object.fromEntries(['fl', 'fi', 'fh', 'fr', 'f8', 'f12', 'pm', 'pg', 'pf', 'ph', 'pc', 'p6', 'ga', 'gg'].map(k => [k, pickT(k)]));
const camp = {
  format: 'emperor-campaign', version: 1, id: 'drill', title: 'Manoeuvres on the Linde', subtitle: 'A fictional exercise for new commanders', years: 'Exercise', tutorial: true,
  description: 'Two divisions and a cavalry brigade must cross a river, find the enemy behind it and take the town of Lindenau within six days. Everything here is invented.',
  start: '1806-09-01', days: 6, first: 'fr', scale: 'Hexes of 6.5 km, one day per turn',
  factions: { fr: { name: 'Blue Army', adj: 'Blue', army: 'Blue Army', color: '#24407c', light: '#8ea6d8', commander: 'You', marchHours: 8, deployHours: 2, orders: 6, forage: 1.2, breakPoint: .42, spies: .7, home: 's' }, pr: { name: 'White Army', adj: 'White', army: 'White Army', color: '#4a4d52', light: '#c9c4b4', commander: 'The umpires', marchHours: 6.5, deployHours: 3, orders: 4, forage: .7, breakPoint: .36, spies: .4, home: 'n' } },
  troopTypes: types,
  formations: [
    { id: 'A', side: 'fr', corps: '1st Division', name: '1st Division', leader: 'Morel', init: 5, hex: at(3, 8), els: [{ t: 'fi', n: '1st Light', m: 1800 }, { t: 'fl', n: '1st Line', m: 1900 }, { t: 'fl', n: '2nd Line', m: 1900 }, { t: 'fl', n: '3rd Line', m: 1800 }, { t: 'f8', n: 'Field battery', m: 200, g: 10 }] },
    { id: 'B', side: 'fr', corps: '2nd Division', name: '2nd Division', leader: 'Garnier', init: 5, hex: at(2, 9), els: [{ t: 'fl', n: '4th Line', m: 2000 }, { t: 'fl', n: '5th Line', m: 1900 }, { t: 'fl', n: '6th Line', m: 1900 }, { t: 'f12', n: 'Heavy battery', m: 220, g: 8 }] },
    { id: 'C', side: 'fr', corps: 'Cavalry Brigade', name: 'Cavalry Brigade', leader: 'Duval', init: 5, hex: at(3, 7), els: [{ t: 'fh', n: '1st Hussars', m: 700 }, { t: 'fh', n: '2nd Hussars', m: 650 }, { t: 'fr', n: '3rd Dragoons', m: 750 }] },
    { id: 'D', side: 'pr', corps: 'Lindenau', name: 'Lindenau Division', leader: 'Von Hagen', init: 3, hex: at(7, 2), els: [{ t: 'pm', n: 'Regiment A', m: 1600 }, { t: 'pm', n: 'Regiment B', m: 1600 }, { t: 'pg', n: 'Grenadiers', m: 800 }, { t: 'p6', n: 'Battery', m: 150, g: 8 }] },
    { id: 'E', side: 'pr', corps: 'Outposts', name: 'Outposts', leader: 'Von Ruhl', init: 4, hex: at(8, 4), els: [{ t: 'pf', n: 'Fusiliers', m: 700 }, { t: 'ph', n: 'Hussars', m: 600 }] },
    { id: 'F', side: 'pr', corps: 'Lindenau', name: 'Reserve', leader: 'Von Orff', init: 2, hex: at(8, 1), els: [{ t: 'pm', n: 'Regiment C', m: 1500 }, { t: 'pc', n: 'Cuirassiers', m: 700 }] },
    { id: 'G', side: 'pr', corps: 'Garrisons', name: 'Garrison of Eckstein', leader: 'Commandant', init: 1, fixed: true, hex: at(11, 4), els: [{ t: 'ga', n: 'Garrison', m: 700 }, { t: 'gg', n: 'Fortress guns', m: 60, g: 6 }] },
  ],
  map: { cols, rows, hexKm: 6.5, terrain, rivers: [], riverSides, roads, bridges, towns: [
    { id: 'suedheim', hex: at(2, 9), name: 'Südheim', size: 2, owner: 'fr', vp: 5, depot: true, base: true }, { id: 'kreuzhof', hex: at(3, 7), name: 'Kreuzhof', size: 1, owner: 'fr', vp: 0 }, { id: 'brueckenau', hex: at(5, 5), name: 'Altbrück', size: 1, owner: 'pr', vp: 5 }, { id: 'furth', hex: at(7, 5), name: 'Furthof', size: 1, owner: 'pr', vp: 5 },
    { id: 'muehlberg', hex: at(8, 4), name: 'Mühlberg', size: 1, owner: 'pr', vp: 5 }, { id: 'lindenau', hex: at(7, 2), name: 'Lindenau', size: 2, owner: 'pr', vp: 30, depot: true }, { id: 'nordhof', hex: at(8, 1), name: 'Nordhof', size: 1, owner: 'pr', vp: 10, depot: true, base: true }, { id: 'eckstein', hex: at(11, 4), name: 'Eckstein', size: 1, owner: 'pr', vp: 15, fort: 2, depot: true, base: true } ] },
  weather: { fog: 0, rain: 0 },
  ai: { fr: { stance: 'advance', goals: ['brueckenau', 'furth', 'muehlberg', 'lindenau', 'eckstein', 'nordhof'] }, pr: { stance: 'delay', goals: ['lindenau', 'muehlberg', 'nordhof'], plan: { Outposts: [[0, 'muehlberg'], [2, 'lindenau']], Lindenau: [[0, 'lindenau']] } } },
  victory: { attacker: 'fr', levels: [[55, 'Blue wins the exercise'], [35, 'A drawn exercise'], [-999, 'White wins the exercise']], lossPoint: 500 },
  history: { articles: [{ title: 'About this exercise', text: 'The Linde, its towns and both armies are invented. The troop types are taken from the campaign of 1806 so that what you learn here applies there.', src: [] }], days: [], leaders: [] }, sources: {}, credits: 'Fictional map.',
};
mkdirSync(new URL('../campaigns/drill/', import.meta.url), { recursive: true }); writeFileSync(new URL('../campaigns/drill/campaign.json', import.meta.url), JSON.stringify(camp, null, 1)); console.log('drill campaign written');
