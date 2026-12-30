// Every number that shapes play lives here. docs/RULES.md explains each table in prose.
export const DAY_START = 6, DUSK = 18, DAY_HOURS = 12;

export const TERRAIN = { // campaign hexes; hours for infantry on a road and across country
  p: { name: 'Plain', road: 1.8, off: 2.8, forage: 1 },
  h: { name: 'Hills', road: 2.1, off: 3.5, forage: .8 },
  w: { name: 'Woods', road: 1.9, off: 3.6, forage: .6 },
  k: { name: 'Wooded hills', road: 2.2, off: 4.4, forage: .5 },
  m: { name: 'Mountains', road: 2.6, off: 6, forage: .3 },
};
export const RIVER = { // extra hours without a bridge
  1: { name: 'Stream', hours: .7 }, 2: { name: 'River', hours: 6 }, 3: { name: 'Great river', hours: Infinity },
};
export const CAMP = {
  stackMen: 42000, collapse: .18, cavSpeed: .62, battleOrderSlow: 1.8, rainSlow: 1.3, zocHours: 1.5, maxHours: 12,
  bread: 4, supplyRange: 16, depotRange: 12, roadWagon: 1, offWagon: 2.2, mountainWagon: 3,
  maskMen: 2500, scoutRange: 3, spyCost: 1, patrolCost: 1, depotCost: 3, bridgeCost: 1, fatigueHour: 4,
  recoverRest: 22, recoverMarch: 8,
};
export const TRAITS = {
  skirmish: ['Skirmishers', 'Musketry +25%, suffers 30% less from fire, moves freely in woods.'],
  rifle: ['Rifles', 'Fires over two hexes.'],
  guard: ['Guard', 'Routs only when almost destroyed; +20% in close combat.'],
  grenadier: ['Grenadiers', '+12% in close combat.'],
  elan: ['Attack column', 'Close combat from attack column +15%; changes formation quickly.'],
  rigid: ['Linear drill', 'Volley in line on open ground +12%, but 25% weaker in woods and villages and slow to change formation.'],
  armour: ['Cuirass', 'Loses 30% fewer men in close combat.'],
  heavy: ['Heavy cavalry', 'Charge +25%.'],
  light: ['Light cavalry', 'Scouts three hexes on the campaign map and doubles pursuit.'],
  impetuous: ['Impetuous', 'Charge +12%, but loses more order after charging.'],
  horse: ['Horse artillery', 'Moves six hexes and needs only one movement point to unlimber, so it can advance five hexes and still fire.'],
  heavygun: ['12-pounders', 'Range four hexes.'],
  reluctant: ['Reluctant ally', 'Loses order faster under heavy loss.'],
  garrison: ['Garrison', 'Cannot leave its fortress.'],
};
export const FORM = {
  col: { name: 'March column', short: 'Column', arm: 'inf', mp: 4, fire: .015, melee: .8, vsGun: 1.35, vsMusket: 1.15 },
  att: { name: 'Attack column', short: 'Attack col.', arm: 'inf', mp: 3, fire: .024, melee: 1.15, vsGun: 1.35, vsMusket: 1.1 },
  line: { name: 'Line', short: 'Line', arm: 'inf', mp: 2, fire: .055, melee: .92, vsGun: 1, vsMusket: 1 },
  sq: { name: 'Square', short: 'Square', arm: 'inf', mp: 1, fire: .02, melee: 0, vsGun: 2, vsMusket: 1.4 },
  ccol: { name: 'March column', short: 'Column', arm: 'cav', mp: 8, fire: 0, melee: .75, vsGun: 1.35, vsMusket: 1.2 },
  chg: { name: 'Charge line', short: 'Charge line', arm: 'cav', mp: 6, fire: 0, melee: 1, vsGun: 1.1, vsMusket: 1.1 },
  lim: { name: 'Limbered', short: 'Limbered', arm: 'art', mp: 4, fire: 0, melee: 0, vsGun: 1.2, vsMusket: 1.2 },
  unl: { name: 'Unlimbered', short: 'In battery', arm: 'art', mp: 0, fire: 1, melee: 0, vsGun: .6, vsMusket: 1 },
};
export const ARM_FORMS = { inf: ['col', 'att', 'line', 'sq'], cav: ['ccol', 'chg'], art: ['lim', 'unl'] };
export const GUN = { 1: 22.5, 2: 12.5, 3: 7.5, 4: 5 }; // men hit per gun and hour at each range
export const BATTERY = { // moving and defending guns; unlimber = movement points for either change
  unlimber: 2, horseMp: 6, horseUnlimber: 1,
  closing: 26, closingFlank: .5, closingCav: .5, closingShock: .8, // canister at a charging enemy: men hit per gun, share against flank or rear, share against cavalry, share of the usual loss of cohesion
};
export const COVER = { '.': 1, w: .6, v: .5, f: .35 };
export const BATTLE = {
  w: 24, h: 20, shaken: 30, rout: 12, cohesionPerLoss: 210, recover: 9, sight: 12, fogSight: 2,
  cavMass: 2.6, support: .08, squareVsCav: .22, flank: 1.4, rear: 1.7, cavFlank: 1.8,
};
export const DIFFICULTY = {
  easy: { name: 'Easy', orders: -.25, combat: .92, noise: 7, scout: .75, coordination: .6 },
  normal: { name: 'Normal', orders: 0, combat: 1, noise: 2, scout: 1, coordination: 1 },
  hard: { name: 'Difficult', orders: .3, combat: 1.12, noise: .5, scout: 1.15, coordination: 1.25 },
};
/** What a level means for the computer in command of faction f; a module may set its own values in `difficulty`. */
export const skill = (f, level) => ({ ...(DIFFICULTY[level] || DIFFICULTY.normal), ...f?.difficulty?.[level] });
