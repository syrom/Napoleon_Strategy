# Campaign format

A campaign is one JSON file. The core reads everything about a war from it: armies, map, weather, victory, plans of the computer and history. To add one, either

- put it into `campaigns/<id>/campaign.json` and run `npm run build`, or
- choose **Import a campaign** in the game.

The file is checked on import, and problems are listed in plain words. `campaigns/drill/campaign.json` is the smallest complete example. In the game, **File** beside a campaign exports it as a starting point.

## Top level

| Field | Meaning |
|---|---|
| `format`, `version` | `"emperor-campaign"`, `1` |
| `id`, `title`, `subtitle`, `description`, `years`, `scale` | Texts; `id` must be unique |
| `start`, `days`, `first` | First date (`1806-10-08`), number of turns, side that moves first |
| `factions` | Exactly two sides, see below |
| `troopTypes` | Kinds of troops |
| `formations` | Divisions and brigades with their start hexes |
| `map` | The theatre |
| `weather` | `fog` and `rain` as daily chances; `fixed` sets single days, such as `{"6": {"fog": 10}}` for fog until 10:00 on day 7 |
| `ai` | Plans of the computer per side |
| `victory` | `attacker`, `levels`, `lossPoint`, `historic`; optional `sides`, `notes`, `collapse` |
| `history` | `articles`, `days`, `leaders` for the Historical Facts section |
| `sources`, `credits` | Links and licences shown in the game |

## Sides

`"fr": { name, adj, army, color, light, commander, marchHours, deployHours, orders, forage, breakPoint, spies, home, difficulty }`

`breakPoint` is the share of strength an army may lose in battle before it breaks. `spies` is the chance that agents find a formation. `home` (`"n"` or `"s"`) is the direction of retreat. The keys of the sides are free, but figures and the tutorial use `fr` and `pr`.

`difficulty` is optional. It replaces values of `DIFFICULTY` in `src/core/rules.js` when the computer commands this side, for example `{ "hard": { "combat": 1.3 } }`. Possible values are `orders`, `combat`, `noise`, `scout` and `coordination`. Use it if a level proves too easy or too hard in a balance series.

## Troop types

`"fl": { name, arm, sprite, q, traits }` with `arm` = `inf`, `cav` or `art`, quality `q` from 1 to 10 and abilities from the list in `src/core/rules.js`. Set `iconic: true` with `text`, `strong`, `weak` and `src` to show the type under *Famous units*.

Figures available as `sprite`: `fr_line fr_light fr_guard fr_foot_art fr_horse_art fr_cuir fr_drag fr_huss fr_chass fr_gchass fr_hgren fr_general pr_musk pr_gren pr_fus pr_jag pr_foot_art pr_horse_art pr_cuir pr_drag pr_huss pr_general sx_line sx_heavy sx_chev sx_huss sx_art bv_line`. In the dress of 1813: `f3_line fr_yguard s3_line pl_line pl_lanc p3_line p3_lw p3_lwcav p3_huss p3_cuir p3_drag p3_jag p3_foot_art p3_horse_art at_line at_gren at_grenz at_jag at_cuir at_huss at_foot_art ru_line ru_guard ru_jag ru_cuir ru_coss ru_foot_art sw_line`. New ones are added in `art/` and cut with `tools/build_sprites.py`.

Figures belong to the game, not to the campaign file. A figure the game does not know appears as French line infantry, so an older version can play a newer module, but with the wrong uniforms.

## Formations

```json
{ "id": "c31", "side": "fr", "corps": "III Corps", "name": "1st Division", "leader": "Morand", "init": 6, "hex": 1187,
  "els": [ { "t": "fi", "n": "13e Léger", "m": 1700 }, { "t": "f8", "n": "Morand's battery", "m": 270, "g": 13 } ] }
```

`init` (1 to 6) drives marching to the guns. Optional: `order` (`"M"` march column, `"B"` battle order) and `fat` (fatigue at the start). `fixed: true` makes a garrison. `hex` may be a number or the id of a town.

## Map

Hexes are pointed at the top and numbered row by row: `hex = row * cols + column`; odd rows are shifted half a hex to the right. Directions run clockwise from the upper right: 0 = NE, 1 = E, 2 = SE, 3 = SW, 4 = W, 5 = NW.

| Field | Meaning |
|---|---|
| `cols`, `rows`, `hexKm` | Size |
| `terrain` | One letter per hex: `p` plain, `h` hills, `w` woods, `k` wooded hills, `m` mountains |
| `riverSides` | `[hex, direction, class]`; 1 stream, 2 river, 3 great river |
| `roads`, `bridges` | Pairs of neighbouring hexes |
| `towns` | `id, hex, name, size` (1 to 3), `owner`, `vp`; optional `depot`, `base`, `fort` (1 to 4) |
| `rivers` | Optional courses for drawing: `name`, `class`, `pts` in km |
| `elevation` | Optional metres per hex |
| `fine` | Optional 360 m grid for real battlefields: `cols`, `rows`, `hexKm`, `levelMetres`, `data` |
| `backdrop` | Optional relief picture as a data URI |

Without `fine` the game invents battlefields that fit the terrain. Without `backdrop` it draws the relief itself.

## Plans of the computer

`stance` is `advance` or `delay`. `plan` holds one entry per corps name: for an advancing side a list of towns to head for, for a delaying side a list of `[day, town]`, the place to gather from that day on. `goals` serves corps without a plan. The computer leaves the plan when it sees a chance or a danger.

## Victory

`levels` lists `[points, text]` from the best result of the attacker to the worst; the last one should be `-999`. The upper half counts as a victory of the attacker, the lower half as one of the defender, and a middle level as a draw. Run `npm run simulate` to see typical scores before you set them.

`sides` is optional and gives the player of one side a table of his own. A side without an entry uses `levels`. The points are still those of the attacker, and the order still runs from his best result to his worst. `notes` holds one optional sentence per side for the briefing.

```json
"sides": { "pr": [[240, "Decisive French victory"], [195, "Indecisive campaign"], [-999, "Prussian victory"]] },
"notes": { "pr": "You face the stronger army." }
```

The table changes only the verdict. Rules and computer play do not read it.

`collapse` is optional: the share of its first strength below which a field army has ceased to exist. The campaign then ends at once with a decisive victory of the enemy. The usual value is `CAMP.collapse` in `src/core/rules.js` (0.18). A long campaign with heavy losses needs a lower one; 1813 uses 0.1.

## How the modules of 1806 and 1813 were made

`tools/build_map.py` turns elevation, land cover, rivers and places into `map.json` and `backdrop.jpg`. Its three arguments are the folder of the raw geodata, the folder of the campaign and the list of towns, roads and bridges (`tools/jena_towns.py`, `tools/leipzig_towns.py`). The raw geodata is too large for this repository; the script names its inputs. `tools/build_jena.mjs` and `tools/build_leipzig.mjs` add the order of battle, history, plans and victory levels. The historical texts of 1813 are in `campaigns/leipzig-1813/history.json`. The module of 1813 needed two general additions to `src/core/`: the optional `difficulty` of a side and the optional `victory.collapse`.
