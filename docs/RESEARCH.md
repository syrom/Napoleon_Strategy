# Research and design choices

## 1. What earlier games did

| Topic | Precedent | Taken over as |
|---|---|---|
| Scale and command | [Campaigns of Napoleon 1X](https://napoleongames.com/pages/campaigns-of-napoleon-series-1x): two days a turn, two miles a hex; one centre of operations turns points into movement commands | One day a turn, 6.5 km a hex; a daily number of orders, one per corps |
| Hidden movement | [Library of Napoleonic Battles](https://gamers-hq.de/media/pdf/47/7b/1a/TLNB_SeriesRules-7-38-2.pdf): all forces start hidden, vedettes cover them. [Napoleon 1806](https://gamers-hq.de/media/pdf/f2/c1/81/Napoleon_1806_Rules_Final_Light.pdf): corps are revealed only in combat | Fog of war, light cavalry as eyes and as screen, estimates instead of exact numbers |
| Detection | [Wars of Napoleon](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/459470/manuals/Wars_of_Napoleon_manual_EBOOK.pdf): detection against hide value, a surplus improves accuracy | Three grades of knowledge: presence, estimate, exact |
| Supply | [Library of Napoleonic Battles](https://gamers-hq.de/media/pdf/47/7b/1a/TLNB_SeriesRules-7-38-2.pdf): a supply path of at most 14 hexes | Wagon points along roads, cut by troops, bridges and fortresses |
| Fatigue and attrition | [Napoleon 1806](https://gamers-hq.de/media/pdf/f2/c1/81/Napoleon_1806_Rules_Final_Light.pdf): fatigue costs cards and strength. [Campaigns of Napoleon 1X](https://napoleongames.com/pages/campaigns-of-napoleon-series-1x): march attrition depends on distance | Hours beyond the normal march bring fatigue, fatigue brings stragglers |
| Marching to the guns | [Wars of Napoleon](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/459470/manuals/Wars_of_Napoleon_manual_EBOOK.pdf): neighbours join after a check of distance and leader | Initiative of the leader, two hexes, arrival at a calculated hour |
| March and battle order | [Library of Napoleonic Battles](https://gamers-hq.de/media/pdf/47/7b/1a/TLNB_SeriesRules-7-38-2.pdf): road march is fast but may not attack | Two orders with hours to change between them |
| Stone, scissors, paper | [Napoleon, Columbia Games](https://columbiagames.com/rules/3201-Rules4.pdf): cavalry loses its shock against squares, artillery gains. [Commands & Colors: Napoleonics](https://www.gmtgames.com/living_rules/CCN-RULES-2012.pdf): squares cannot move, cavalry bounces off, combined arms add up | The same circle with facing, cohesion and terrain |

## 2. Main design choices

Three decisions were put to the owner of the project and settled by him: a separate battle map, a period map with uniformed figures, and one first commit on `main` with everything else through pull requests. The table shows the main alternatives for the other questions and why the game does it this way:

| Question | Alternatives | Choice and reason |
|---|---|---|
| Turn order | Simultaneous orders; impulses; alternating days | Alternating days. The other two are more realistic, but harder to read and to play on one screen. |
| Unit on the campaign map | Corps; division; regiment | Division, activated by corps. It lets a corps arrive piece by piece, as happened in the meeting at Auerstedt. |
| Unit in battle | Battalion; regiment; division | Regiment. Formations still make sense and a corps battle remains playable. |
| Supply | Counted stocks; range from magazines; none | Range plus four days of bread. It shows cut lines clearly without bookkeeping. |
| Combat | Dice table; card play; losses plus cohesion | Losses plus cohesion. Units run long before they are destroyed. |
| Difficulty | Cheating with full sight; more troops; better or worse staff work | Staff work first (orders, judgement, scouting), a small combat bonus second. The computer never sees through the fog. |
| Platform | Installed program; game engine; browser file | One HTML file that runs offline everywhere. |

## 3. Pace and tactics

- One [survey of Napoleon's tactics](https://burnhamcivic.org/napoleon-tactics.html) gives 10 to 15 miles a day for eighteenth-century armies and a routine 15 miles for Napoleonic corps, with 20 to 30 at the extreme. In the game a normal march on a plain road is 4 hexes (26 km, 16 miles) for the French and 3 hexes (19.5 km, 12 miles) for the Prussians; a French forced march reaches 6 hexes (39 km, 24 miles).
- [Napoleonic tactics](https://en.wikipedia.org/wiki/Napoleonic_tactics) rested on the mutual threat of the three arms: squares against cavalry, guns against squares.
- French 12-pounders had a maximum range of about 1,800 m and were most effective up to 900 m ([Chandler, Jena 1806](https://archive.org/stream/jena-1806-napoleon-destroys-prussia/Jena%201806%20Napoleon%20Destroys%20Prussia_djvu.txt)). In the game they fire up to four hexes (1,440 m), with most effect at one and two.

## 4. The campaign of 1806

### Strength

| Side | Source | In the game |
|---|---|---|
| French | About [180,000 men](https://waratlas.app/campaign/jena-1806/) crossed the forest. Division totals from the [order of battle](https://en.wikipedia.org/wiki/Battle_of_Jena%E2%80%93Auerstedt_order_of_battle) | 166,074 men, 326 guns, with the Bavarian division and two garrisons |
| Prussians and Saxons | About [130,000 and 20,000](https://waratlas.app/campaign/jena-1806/). Regiments at standard strength from the [Treuenfeld order of battle](https://groups.google.com/g/rec.games.miniatures.historical/c/OCwrKfmRlWA) | 155,120 men, 336 guns, with Württemberg's Reserve and four garrisons |

### Start on 8 October

The three French columns (Bayreuth and Hof, Kronach, Coburg) follow [War Atlas](https://waratlas.app/campaign/jena-1806/) and [Maude, The Jena Campaign](http://archive.org/stream/campaignofjena18025230mbp/campaignofjena18025230mbp_djvu.txt). The Prussian positions between Eisenach, Erfurt, Jena, Saalfeld and Schleiz follow the same books and [Chandler, Jena 1806](https://archive.org/stream/jena-1806-napoleon-destroys-prussia/Jena%201806%20Napoleon%20Destroys%20Prussia_djvu.txt). Positions are placed to the nearest hex or town.

### What happened

| Date | Event | Source |
|---|---|---|
| 9 Oct | Schleiz | [War Atlas](https://waratlas.app/campaign/jena-1806/) |
| 10 Oct | Saalfeld, Prince Louis Ferdinand killed | [War Atlas](https://waratlas.app/campaign/jena-1806/) |
| 12 Oct | Davout and Bernadotte at Naumburg | [War Atlas](https://waratlas.app/campaign/jena-1806/) |
| 14 Oct | Jena and Auerstedt | [Battle of Auerstedt](https://en.wikipedia.org/wiki/Battle_of_Auerstedt) |
| 16 Oct | Erfurt capitulates, 10,000 to 12,000 men and 65 guns | [Capitulation of Erfurt](https://en.wikipedia.org/wiki/Capitulation_of_Erfurt) |
| 17 Oct | Halle, about 5,000 Prussian losses | [Battle of Halle](https://en.wikipedia.org/wiki/Battle_of_Halle) |
| 20 Oct | Elbe crossed at Wittenberg and Dessau | [War Atlas](https://waratlas.app/campaign/jena-1806/) |

### Army character

| Observation | Source | In the game |
|---|---|---|
| Grawert's line stood in the open before Vierzehnheiligen for about two hours and fired volleys at skirmishers behind walls | [War Atlas](https://waratlas.app/campaign/jena-1806/) | "Linear drill": strong in the open, weak against villages |
| Clausewitz blamed indecision in the Prussian command | [Notes on Prussia](http://www.clausewitzstudies.org/readings/1806/Clausewitz-ExcerptsFromNotesOnPrussia1806.pdf) | 7 orders instead of 10, longer change to battle order |
| Bernadotte's corps fought at neither Jena nor Auerstedt | [Bernadotte](https://en.wikipedia.org/wiki/Bernadotte) | Initiative 2 to 3 in I Corps, 5 to 6 in III Corps |

## 5. Famous units

The game shows a figure, a text, strengths, weaknesses and sources for each under **Historical Facts, Famous units**. The special abilities are listed in the [rules](RULES.md#special-abilities).

| Unit | Quality | Special abilities | Source |
|---|---|---|---|
| French light infantry | 7 | Attack column, Skirmishers | [napoleon-series.org](https://www.napoleon-series.org/military-info/battles/1806/PrussianLight/c_prussianlight3.html), [frederic.berjaud.free.fr](http://frederic.berjaud.free.fr/17e_Leger/17eme_leger.htm) |
| Foot Grenadiers and Chasseurs of the Guard | 9 | Attack column, Guard | [sramakvvl.be](https://sramakvvl.be/1789/Site%201789/1789-1815.com/arfr2_gi_grp.html) |
| Bavarian line infantry | 4 | – | [hdbg.eu](https://hdbg.eu/koenigreich/index.php/objekte/index/id/366) |
| French cuirassiers | 7 | Heavy cavalry, Cuirass | [baccus6mm.com](https://www.baccus6mm.com/_paintingguides/NAP_France.pdf), [archive.org](https://archive.org/stream/jena-1806-napoleon-destroys-prussia/Jena%201806%20Napoleon%20Destroys%20Prussia_djvu.txt) |
| Carabiniers à cheval | 7 | Heavy cavalry | [en.wikipedia.org](https://en.wikipedia.org/wiki/%C3%89tienne_Marie_Antoine_Champion_de_Nansouty), [baccus6mm.com](https://www.baccus6mm.com/_paintingguides/NAP_France.pdf) |
| French hussars | 6 | Light cavalry, Impetuous | [waratlas.app](https://waratlas.app/campaign/jena-1806/) |
| Horse Grenadiers of the Guard | 9 | Heavy cavalry, Guard | [de.wikipedia.org](https://de.wikipedia.org/wiki/Grenadiers_%C3%A0_cheval_de_la_Garde_imp%C3%A9riale) |
| Guard Chasseurs à cheval and Mamelukes | 8 | Light cavalry, Guard | [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Jena%E2%80%93Auerstedt_order_of_battle) |
| French 12-pounders | 6 | 12-pounders | [en.wikipedia.org](https://en.wikipedia.org/wiki/Canon_de_12_Gribeauval) |
| Prussian musketeers | 5 | Linear drill | [napoleon-series.org](https://www.napoleon-series.org/military-info/battles/1806/PrussianLight/c_prussianlight3.html) |
| Prussian Foot Guards | 8 | Linear drill, Guard | [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Jena%E2%80%93Auerstedt_order_of_battle), [waratlas.app](https://waratlas.app/campaign/jena-1806/) |
| Prussian fusiliers | 6 | Skirmishers | [napoleon-series.org](https://www.napoleon-series.org/military-info/battles/1806/PrussianLight/c_prussianlight3.html), [napnuts.tripod.com](https://napnuts.tripod.com/napwars/frameprussianltinf.htm) |
| Feldjäger and Weimar rifles | 7 | Skirmishers, Rifles | [napoleon-series.org](https://www.napoleon-series.org/military-info/battles/1806/PrussianLight/c_prussianlight3.html), [de.wikipedia.org](https://de.wikipedia.org/wiki/J%C3%A4ger_%28Milit%C3%A4r%29) |
| Gardes du Corps and Gensdarmes | 8 | Heavy cavalry, Guard | [de.wikipedia.org](https://de.wikipedia.org/wiki/Regiment_der_Gardes_du_Corps) |
| Queen’s Dragoons (Ansbach-Bayreuth) | 8 | Heavy cavalry, Impetuous | [de.wikipedia.org](https://de.wikipedia.org/wiki/K%C3%BCrassier-Regiment_%E2%80%9EK%C3%B6nigin%E2%80%9C_%28Pommersches%29_Nr._2) |
| Prussian hussars | 7 | Light cavalry | [perry-miniatures.com](https://www.perry-miniatures.com/hussars-of-the-kingdom-of-prussia-1806-1807/), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Jena%E2%80%93Auerstedt_order_of_battle) |
| Saxon line infantry | 4 | Linear drill, Reluctant ally | [napoleon-series.org](https://www.napoleon-series.org/military-info/Despeche/Depesche7_english.pdf), [waratlas.app](https://waratlas.app/campaign/jena-1806/), [en.wikipedia.org](https://en.wikipedia.org/wiki/Capitulation_of_Erfurt) |
| Saxon Carabiniers and cuirassiers | 7 | Heavy cavalry, Reluctant ally | [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Jena%E2%80%93Auerstedt_order_of_battle) |

Ordinary line infantry has quality 6 (French), 5 (Prussian) and 4 (Saxon, Bavarian). Quality and abilities are my judgement from these texts, not measured values.

The figures are generated illustrations based on written descriptions of the uniforms. They have not been checked by a uniform expert; facings and small details may be wrong.

## 6. The map

| Layer | Source | Limits |
|---|---|---|
| Relief | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) | Present-day surface with reservoirs and mines |
| Woods | [ESA WorldCover 2021](https://esa-worldcover.org/) | Woods of today, not of 1806 |
| Rivers, places | [OpenStreetMap](https://www.openstreetmap.org/copyright) | Present-day courses; some villages are newer |
| Roads | Links between the towns, chosen by hand and by shortest path | Schematic, not a historical road map |

## 7. Estimates

These values have no direct source. Corrections are welcome.

- Garrisons of the Plassenburg, Wittenberg, Kronach, Königshofen and Magdeburg
- Division of French division totals among regiments, where only totals are published
- Orders, initiative, foraging, breaking points and all combat values
- Victory points of the towns

## 8. Balance

Computer against computer, 20 campaigns for each French setting and 40 for each Prussian one. The named side was played by the computer in the player's place, so the level's handicaps applied to its opponent. Repeat a row with `node tools/balance.mjs fr easy 20`.

| Player | Level | French points: median (range) | Decisive French | French | Indecisive | Prussian |
|---|---|---|---|---|---|---|
| French | Easy | 208 (150–258) | 7 | 11 | 2 | 0 |
| French | Normal | 203 (154–235) | 3 | 12 | 5 | 0 |
| French | Difficult | 176 (125–215) | 1 | 8 | 10 | 1 |
| Prussian | Easy | 173 (132–235) | 0 | 5 | 3 | 32 |
| Prussian | Normal | 195 (143–233) | 0 | 8 | 12 | 20 |
| Prussian | Difficult | 219 (157–248) | 4 | 22 | 6 | 8 |

The French rows use the general victory table, the Prussian rows the table of the Prussian side (docs/RULES.md, section 4).

### What 1806 would score

The Prussian side was hard to win with one table for both: in 60 campaigns the computer in the player's place won 3. The Prussian player therefore has levels of his own. The yardstick is the real campaign up to 21 October, counted by the rules of the game.

| Item | Low count | High count | Basis |
|---|---|---|---|
| Towns | 208 | 306 | Low: only towns the sources below place in French hands. High: every town on the map except Magdeburg |
| Prussian and Saxon losses | +55 | +68 | Low: 49,266 men, without the garrison of Erfurt, many of whom were wounded from the battles and would count twice. High: with 12,000 men at Erfurt |
| French losses | −15 | −15 | 13,572 men |
| **French points** | **248** | **359** | |

- Losses: [Schleiz, 566 men](https://waratlas.app/campaign/jena-1806/); [Saalfeld, 2,700 against 172](https://en.wikipedia.org/wiki/Battle_of_Saalfeld); [Jena and Auerstedt, 41,000 against 12,600](https://en.wikipedia.org/wiki/Battle_of_Jena–Auerstedt); [Halle, 5,000 against 800](https://en.wikipedia.org/wiki/Battle_of_Halle); [Erfurt, about 12,000](https://en.wikipedia.org/wiki/Capitulation_of_Erfurt).
- Towns in the low count: the seven French places at the start (30 points); Erfurt, Weimar, Jena, Apolda, Auerstedt, Kösen, Naumburg, Weißenfels, Merseburg, Halle, Leipzig, Wittenberg, Dessau, Bernburg, Halberstadt, Nordhausen, Sondershausen, Langensalza, Saalfeld, Schleiz, Gera, Hof.
- Leipzig fell on [18 October](https://collections.louvre.fr/ark:/53355/cl020212345). Soult and Ney passed Sondershausen and Nordhausen, reached Halberstadt on 19 and 20 October, and Bernadotte was at Bernburg on 19 October ([Clausewitz, translated by Lanza](http://www.clausewitzstudies.org/readings/1806/Clausewitz-ExcerptsFromNotesOnPrussia1806.pdf)). Murat went from Erfurt by [Langensalza](https://dn790003.ca.archive.org/0/items/joachimmuratmars00atteuoft/joachimmuratmars00atteuoft.pdf). Davout reached Wittenberg on [20 October](https://www.napoleon-series.org/military-info/Despeche/Depesche7_english.pdf).
- Not in the low count: Kulmbach, where Bavarians held the town from 10 October but [the fortress resisted until 25 November](https://www.napoleon-series.org/military-information/organization-strategy-tactics/our-allies-the-bavarians-appendix-ii-capitulation-of-the-fortress-of-plassenburg/), and all places without a source for their occupation.

### How the Prussian levels were set

History alone is no useful target. No computer-played campaign with the Prussian side in the player's place came near the high count, and none passed 248, so “better than 1806” would be won nearly every time. The levels join both measures:

- 240 or more, about the low count of history: decisive French victory
- below 195, near the middle of the games on normal: Prussian victory
- below 165, reached in about one game in six on normal: decisive Prussian victory

They were set on 60 campaigns (seeds from 5000) and then checked on 120 others (seeds from 7000), which are the ones in the table. Prussia won 32 of 40 on easy, 20 of 40 on normal and 8 of 40 on difficult. Repeat a row with `node tools/balance.mjs pr easy 40 7000`.

A person will play differently from the computer, and no series with human players has been made yet.
