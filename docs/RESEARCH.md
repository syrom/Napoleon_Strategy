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

Computer against computer, 40 campaigns for each row. The named side was played by the computer in the player's place, so the level's handicaps applied to its opponent. Repeat a row with `node tools/balance.mjs fr easy 40 7000`.

| Player | Level | French points: median (range) | Decisive French | French | Indecisive | Prussian |
|---|---|---|---|---|---|---|
| French | Easy | 205 (157–249) | 13 | 22 | 5 | 0 |
| French | Normal | 183 (119–246) | 5 | 17 | 16 | 2 |
| French | Difficult | 172 (125–235) | 3 | 13 | 15 | 9 |
| Prussian | Easy | 179 (127–240) | 1 | 2 | 8 | 29 |
| Prussian | Normal | 190 (143–244) | 2 | 6 | 9 | 23 |
| Prussian | Difficult | 202 (161–265) | 3 | 13 | 11 | 13 |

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

History alone is no useful target. When the levels were set, no computer-played campaign with the Prussian side in the player's place came near the high count, and none passed 248, so “better than 1806” would be won nearly every time. The levels join both measures:

- 240 or more, about the low count of history: decisive French victory
- below 195, near the middle of the games on normal: Prussian victory
- below 165, reached in about one game in six on normal: decisive Prussian victory

They were set with version 1 on 60 campaigns (seeds from 5000) and then checked on 120 others (seeds from 7000): Prussia won 32 of 40 on easy, 20 of 40 on normal and 8 of 40 on difficult. The same 120 campaigns under the artillery rules of version 2 (section 10) are the ones in the table. Prussia won 29, 23 and 13 of 40, so the levels still stand clearly apart and the victory table was left as it is. "Difficult" has become somewhat easier for a Prussian player.

Whether normal is too easy was checked with more games. A first series of 20 French campaigns (seeds from 5000) gave 16 victories, but the 40 in the table only 22. Together with 40 more Prussian ones (seeds from 5000, 26 victories) the player's side won 38 of 60 as France and 49 of 80 as Prussia, 63% and 61%. Both sides stand alike and the first campaign may be a little kinder, so the tables were kept. Repeat a row with `node tools/balance.mjs pr easy 40 7000`.

A person will play differently from the computer, and no series with human players has been made yet.

## 9. The campaign of 1813

The second module, `campaigns/leipzig-1813`, covers the autumn campaign from the end of the armistice (16 August) to the last day of Leipzig (19 October). It uses the rules of 1806. The core gained two general options: `difficulty`, by which a module can tune a level for one side, and `victory.collapse`, the strength below which a field army counts as destroyed.

### How other games treat it

| Game | Approach | Consequence here |
|---|---|---|
| [Struggle of Nations](http://www.wargameacademy.org/SON/) | The whole autumn campaign with administration and centres of operations | Same span; supply by range instead of bookkeeping |
| [Napoleon at the Crossroads](https://napoleongames.com/pages/napoleon-at-the-crossroads) | 6 km hexes, 24 turns | Almost the same scale (6.5 km), but daily turns, for the campaign was decided by marches of a day or two |
| [Leipzig: The Battle of Nations](https://en.wikipedia.org/wiki/Leipzig:_The_Battle_of_Nations) | The campaign on one map with few units | Confirms the theatre between Berlin, Breslau, Prague and the Saale |
| [1813: Napoleon's Nemesis](https://www.philibertnet.com/en/product/attachment/1435) | Campaign and shorter scenarios | Only the full campaign so far; a shorter one is an open question |

### Strength

| Army | Source | In the game |
|---|---|---|
| Napoleon | About [440,000 men](https://www.waratlas.app/campaign/leipzig-1813/) with all garrisons. Corps totals from the [state of 15 August](http://www.planete-napoleon.com/docs/1813_Napol%E9on_d%E9but_septembre.pdf), regiments from the [Nafziger order of battle](https://www.napoleon-series.org/nafzigger/813HFC.pdf) | 403,080 men, 1,374 guns, including 23,380 men in garrisons |
| Army of Bohemia | [254,314 men, 692 guns](https://www.napoleon-series.org/nafzigger/813HHE.pdf) | 239,230 men, 700 guns |
| Army of Silesia | [105,174 men, 339 guns](https://www.napoleon-series.org/nafzigger/813HHM.pdf) | 103,710 men, 339 guns |
| Army of the North | [Bülow 41,135, Tauentzien 33,170, Swedes 23,263, Winzingerode 29,357](https://www.napoleon-series.org/nafzigger/813HGB.pdf) | 123,229 men, 276 guns |
| Army of Poland, Bennigsen | [59,052 men, 198 guns](https://www.napoleon-series.org/nafzigger/813HIB.pdf) | 54,503 men, 184 guns, on the march from Posen |
| Allied blockades and garrisons | Estimate | 27,980 men, 126 guns |
| **Allies** | About [510,000 men](https://www.waratlas.app/campaign/leipzig-1813/) in the field | 548,652 men, 1,625 guns |

The Imperial Guard has 51,530 men against 58,200 in the source, and Klenau 28,020 against 37,800; part of their men could not be assigned to regiments or serve in other formations of the game.

### Start on 16 August

Positions follow the opening chapters of [Petre, Napoleon's Last Campaign in Germany](https://archive.org/stream/napoleonslastcam00petr/napoleonslastcam00petr_djvu.txt) and [War Atlas](https://www.waratlas.app/campaign/leipzig-1813/), placed to the nearest hex or town. The Guard stands at Bautzen, Ney and Macdonald in Silesia, Oudinot between Luckau and the road to Berlin, Saint-Cyr at Pirna. Bennigsen starts at Posen, because the core has no dated reinforcements; he needs about five weeks to reach the Elbe.

### What happened

| Date | Event | Source |
|---|---|---|
| 12 July | Trachenberg plan: avoid Napoleon, strike his marshals | [Trachenberg Plan](https://en.wikipedia.org/wiki/Trachenberg_Plan) |
| 23 Aug | Großbeeren: Bülow stops Oudinot before Berlin | [Battle of Großbeeren](https://en.wikipedia.org/wiki/Battle_of_Grossbeeren) |
| 26 Aug | Katzbach: Blücher beats Macdonald, who lost some 30,000 men and 103 guns in these days | [Battle of the Katzbach](https://en.wikipedia.org/wiki/Battle_of_the_Katzbach) |
| 26 and 27 Aug | Dresden: Napoleon's last great victory in Germany, about 38,000 against 10,000 | [Battle of Dresden](https://en.wikipedia.org/wiki/Battle_of_Dresden) |
| 27 Aug | Hagelberg: Prussian Landwehr destroys Girard's division | [Battle of Hagelberg](https://en.wikipedia.org/wiki/Battle_of_Hagelberg) |
| 29 and 30 Aug | Kulm: Vandamme surrounded and taken | [Battle of Kulm](https://en.wikipedia.org/wiki/Battle_of_Kulm) |
| 6 Sept | Dennewitz: Ney loses about 22,000 men | [Battle of Dennewitz](https://en.wikipedia.org/wiki/Battle_of_Dennewitz) |
| 3 Oct | Wartenburg: Yorck forces the Elbe | [Battle of Wartenburg](https://en.wikipedia.org/wiki/Battle_of_Wartenburg) |
| 8 Oct | Treaty of Ried: Bavaria changes sides | [Treaty of Ried](https://en.wikipedia.org/wiki/Treaty_of_Ried) |
| 14 Oct | Liebertwolkwitz: great cavalry battle | [Battle of Liebertwolkwitz](https://en.wikipedia.org/wiki/Battle_of_Liebertwolkwitz) |
| 16 to 19 Oct | Leipzig: about 560,000 soldiers | [Battle of Leipzig](https://en.wikipedia.org/wiki/Battle_of_Leipzig) |

### Army character

| Observation | Source | In the game |
|---|---|---|
| Napoleon commanded alone on inner lines; the Allies had three monarchs and four army commanders | [Petre](https://archive.org/stream/napoleonslastcam00petr/napoleonslastcam00petr_djvu.txt) | 19 orders for 19 corps against 11 for 20: Napoleon can move every corps each day, the Allies about half of theirs |
| The French army was full of young conscripts and short of cavalry | [Petre](https://archive.org/stream/napoleonslastcam00petr/napoleonslastcam00petr_djvu.txt) | Line infantry quality 5 instead of 6 |
| Prussia's infantry had learned to fight in column and skirmish line | [Order of battle](https://www.napoleon-series.org/nafzigger/813HHM.pdf), [Prussian army](https://en.wikipedia.org/wiki/Prussian_Army_of_the_Napoleonic_Wars) | "Attack column" and "Skirmishers" instead of "Linear drill" |
| The Landwehr was numerous, badly equipped and brave | [Landwehr](https://de.wikipedia.org/wiki/Ostpreu%C3%9Fische_Landwehr_1813), [Hagelberg](https://en.wikipedia.org/wiki/Battle_of_Hagelberg) | Quality 4, "Attack column" |

### Famous units of 1813

| Unit | Quality | Special abilities | Source |
|---|---|---|---|
| French line infantry | 5 | Attack column | [archive.org](https://archive.org/stream/napoleonslastcam00petr/napoleonslastcam00petr_djvu.txt), [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf) |
| Marine regiments | 6 | Attack column | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf), [waratlas.app](https://www.waratlas.app/campaign/leipzig-1813/) |
| Old Guard infantry | 9 | Attack column, Guard | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf) |
| Young Guard infantry | 7 | Attack column, Skirmishers | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Dresden) |
| French cuirassiers | 6 | Heavy cavalry, Cuirass | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Leipzig) |
| French 12-pounders | 6 | 12-pounders | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Leipzig) |
| Polish infantry | 6 | Attack column | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Leipzig) |
| Polish lancers | 7 | Light cavalry, Impetuous | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf) |
| Saxon infantry | 5 | Reluctant ally | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Grossbeeren), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Leipzig) |
| Bavarian infantry | 4 | Reluctant ally | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HFC.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Treaty_of_Ried) |
| Austrian line infantry | 5 | Linear drill | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HHE.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Dresden) |
| Austrian grenadiers | 7 | Grenadiers, Linear drill | [en.wikipedia.org](https://en.wikipedia.org/wiki/Austrian_Army_during_the_French_Revolutionary_and_Napoleonic_Wars), [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HHE.pdf) |
| Grenz infantry | 5 | Skirmishers | [rafaelpardoalmudi.com](https://www.rafaelpardoalmudi.com/austrian_light_infantry.html) |
| Austrian cuirassiers | 7 | Heavy cavalry, Cuirass | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HHE.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Leipzig) |
| Russian line infantry | 6 | Linear drill | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HHM.pdf), [archive.org](https://archive.org/stream/napoleonslastcam00petr/napoleonslastcam00petr_djvu.txt) |
| Russian Guard infantry | 8 | Guard, Linear drill | [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Kulm), [napolun.com](https://www.napolun.com/mirror/napoleonistyka.atspace.com/Russian_infantry.htm) |
| Cossacks | 4 | Light cavalry, Impetuous | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HHM.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Hagelberg) |
| Russian position batteries | 5 | 12-pounders | [en.wikipedia.org](https://en.wikipedia.org/wiki/Arakcheyev_artillery_system) |
| Prussian line and reserve infantry | 6 | Attack column, Skirmishers | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HHM.pdf), [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HGB.pdf) |
| Prussian Landwehr | 4 | Attack column | [de.wikipedia.org](https://de.wikipedia.org/wiki/Ostpreu%C3%9Fische_Landwehr_1813), [thenapoleonicwargamer.blogspot.com](https://thenapoleonicwargamer.blogspot.com/2010/09/uniforms-prussian-landwehr-1813-1815.html), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Hagelberg) |
| Landwehr cavalry | 4 | Light cavalry | [de.wikipedia.org](https://de.wikipedia.org/wiki/Ostpreu%C3%9Fische_Landwehr_1813) |
| Prussian hussars and uhlans | 7 | Light cavalry, Impetuous | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HGB.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Katzbach) |
| Swedish infantry | 6 | Linear drill, Reluctant ally | [napoleon-series.org](https://www.napoleon-series.org/nafzigger/813HGB.pdf), [en.wikipedia.org](https://en.wikipedia.org/wiki/Battle_of_Grossbeeren) |

### Figures in the dress of 1813

28 figures were painted for this module; 14 come from 1806. By 1813 the bicorne was gone from most armies: the French line had worn the [shako since 1807](https://en.wikipedia.org/wiki/Grande_Arm%C3%A9e), the Saxons [since 1810](https://www.napoleon-series.org/military-info/organization/c_saxon3.html), Prussian [infantry, artillery and dragoons since 1808, and the cuirassiers a leather helmet](https://de.wikipedia.org/wiki/Preu%C3%9Fische_Armee). Württembergers, Hessians, Badeners and Westphalians share the Bavarian figure, Russian and Swedish hussars and dragoons share others.

### The map

64 × 56 hexes of 6.5 km from Magdeburg to Posen and from Hof to Glatz, made from the same open data as the map of 1806 (section 6) with the same limits. Elbe and Oder can be crossed only at bridges (the map has 95 on all rivers); some of them stand for sites where the armies threw pontoon bridges, such as Wartenburg. 186 towns are worth 594 points, of which the Allies hold 236 at the start.

### Estimates and simplifications

- Garrisons of Dresden, Königstein, Glogau, Küstrin and all Allied fortresses; the Allied troops blockading Glogau; the corps of Margaron at Leipzig, whose figure is of a later date.
- Division of corps and division totals among regiments and Guard elements, where only totals are published.
- Dresden is not a fortress in the game but an open city with a garrison. As a fortress it fell by siege in a day together with the field army inside.
- The change of sides of Bavaria, and of the Saxons on 18 October, does not happen. Bavarians, Saxons, Württembergers and other German contingents are "reluctant" instead and break earlier.
- Davout and Wallmoden on the lower Elbe, Augereau's corps in Franconia and the Bavarian front on the Inn are left out.
- Orders, foraging, breaking points, combat values and points of the towns are my judgement.

### Balance

Computer against computer, the named side in the player's place: 56 campaigns for each row on normal (seeds from 5000, 6000, 7000 and 9000, 14 each), 28 on difficult (seeds from 5000 and 7000) and 14 on easy (seeds from 7000). Repeat a row with `node tools/balance.mjs fr easy 14 7000 campaigns/leipzig-1813/campaign.json`. All points are Allied points; the results are seen from the player.

| Player | Level | Allied points: median (range) | Decisive victory | Victory | Indecisive | Defeat | Decisive defeat |
|---|---|---|---|---|---|---|---|
| French | Easy | 340 (267–393) | 11 | 3 | 0 | 0 | 0 |
| French | Normal | 427 (347–523) | 12 | 18 | 10 | 5 | 11 |
| French | Difficult | 468 (360–523) | 2 | 4 | 1 | 0 | 21 |
| Allied | Easy | 481 (381–538) | 10 | 3 | 0 | 1 | 0 |
| Allied | Normal | 420 (323–542) | 11 | 18 | 10 | 11 | 6 |
| Allied | Difficult | 386 (326–512) | 1 | 3 | 7 | 12 | 5 |

On normal the player's side wins 30 of 56 campaigns as France (54%) and 29 of 56 as the Allies (52%).

**How the levels were set.** With the first tables of version 2 the player's side won only 15 of 42 campaigns as France and 15 of 42 as the Allies, and most results lay at the two ends of the table. There were two causes:

- *A sudden end.* A field army below 18% of its first strength ended the campaign with a decisive defeat, whatever the score. That suits the ten days of 1806. In the 65 days of 1813 it cut off 34 of 84 campaigns. History itself stood near that limit: about [70,000 men](https://www.napoleon.org/en/history-of-the-two-empires/articles/200-years-ago-1814-the-french-campaign-step-by-step/) of Napoleon's army reached Mainz, [besides 35,000 stragglers](https://www.britannica.com/event/Napoleonic-Wars/Dispositions-for-the-autumn-campaign), and 18% of the 379,700 men of the French field army are 68,000. The limit for 1813 is now 10% (`victory.collapse`). It ended 7 of the 112 campaigns on normal.
- *One table for both sides.* With equal targets the two players' chances add up to at most 100%, less the draws. Each side now has its own table, as in 1806.

The tables were set on the seeds from 5000 and 6000 and checked on those from 7000 and 9000, which had no part in the choice:

| Player | Set on: win, draw, loss (28) | Checked on: win, draw, loss (28) |
|---|---|---|
| French | 15, 6, 7 | 15, 4, 9 |
| Allied | 14, 6, 8 | 15, 4, 9 |

**Orders per day.** The artillery rules of version 2 (section 10) upset the balance of version 1: with the old 16 French and 13 Allied orders a day the Allies won 47 of 56 campaigns on normal, nearly always by destroying the French army. The following was tried on normal, still with the first tables and the limit of 18% (seeds from 5000):

| Change | Result |
|---|---|
| Nothing | The Allies won 22 of 28 |
| Combat values 6% apart | The Allies won 20 of 28 |
| Three other pairs of breaking points | The Allies won 17 to 24 of 28 |
| 18 French and 12 Allied orders | The Allies won 18 of 28 |
| **19 French and 11 Allied orders** | **The Allies won 9 of 28, 7 were indecisive; adopted** |

The price of the change is that an Allied player can order only 11 of his 20 corps a day.

**Difficult.** The usual values of the level (30% more orders, 112% in combat) do not suit 1813, so the module sets its own. Win, draw and loss are the player's; the seeds from 5000 served for the choice, those from 7000 for the check.

| Player | Computer's side on difficult | Seeds from 5000 | Seeds from 7000 |
|---|---|---|---|
| Allied | French at 120% (first setting of version 2) | – | 6, 6, 2 |
| **Allied** | **French at 125%** | **2, 4, 8** | **2, 3, 9** |
| Allied | French at 130% | 1, 3, 10 | – |
| French | Allies with 14 orders at 112% (usual values) | – | 0, 0, 14 |
| French | Allies with 14 orders at 104% | 1, 0, 13 | – |
| French | Allies with 12 orders at 112% | 2, 1, 11 | 1, 2, 11 |
| **French** | **Allies with 13 orders at 105%** | **4, 0, 10** | **2, 1, 11** |
| French | Allies with 12 orders at 105% | 6, 2, 6 | 4, 1, 9 |

The number of orders weighs more than the combat value. For a French player "difficult" is still mostly all or nothing: 21 of his 28 campaigns ended in a decisive defeat, 17 of them with the end of the field army.

**Limits.** No series with human players has been made yet. The computer's campaigns are bloodier than history: on normal the French lose some 250,000 men, stragglers counted half, against about 218,000 in 1813.

### What 1813 would score

| Item | Low count | High count | Basis |
|---|---|---|---|
| Towns | 433 | 485 | High: all 594 points except the places the French still held, Dresden, Königstein, Torgau, Wittenberg, Magdeburg, Glogau and Küstrin (109). Low: also without the places below (52) |
| French losses | +87 | +97 | Low: 218,000 men. High: with the 50,000 sick, who count half like stragglers |
| Allied losses | −70 | −55 | Low: 175,000 men, an allowance for the sick and for fights not listed. High: 136,500 men in the battles listed |
| **Allied points** | **450** | **527** | |

- French losses: [150,000 men before Leipzig, besides 50,000 sick; at Leipzig 38,000 killed and wounded and at least 30,000 captured](https://en.wikipedia.org/wiki/Battle_of_Leipzig).
- Allied losses: [Dresden, 38,000](https://en.wikipedia.org/wiki/Battle_of_Dresden); [campaign on the Katzbach, 22,000](https://en.wikipedia.org/wiki/Battle_of_the_Katzbach); [Hagelberg, 1,759](https://en.wikipedia.org/wiki/Battle_of_Hagelberg); [Kulm, 11,000](https://en.wikipedia.org/wiki/Battle_of_Kulm); [Dennewitz, 9,700](https://en.wikipedia.org/wiki/Battle_of_Dennewitz); [Leipzig, 54,000](https://en.wikipedia.org/wiki/Battle_of_Leipzig).
- Not in the low count, because I have no source for their occupation by 19 October or because they lay on the French line of retreat: Lützen, Weißenfels, Freyburg, Naumburg, Kösen, Jena, Merseburg, Querfurt, Eisleben, Gera, Zeitz, Schleiz, Plauen, Hof, Zwickau, Pegau, Barby, Bernburg, Köthen.

## 10. Artillery: the change from version 1 to version 2

In version 1 guns had hardly any influence. This section records how the change was found, so that it can be repeated or undone.

### What history suggests

| Observation | Source |
|---|---|
| Artillery caused at most 20 to 25% of the casualties of a battle, elsewhere 12 to 15%. A battery needed support beside it | [Muir, Tactics and the Experience of Battle](https://dokumen.pub/tactics-and-the-experience-of-battle-in-the-age-of-napoleon-9780300147681.html) |
| Unlimbering took a trained foot crew 14 seconds and a horse crew 22 | [Smola 1827](https://www.napoleon-series.org/military-info/OrdnanceJournal/Issue1/1-01_Smola1827.pdf) |
| The Prussian war game of 1824 allowed two minutes | [Kriegsspiel, period rules](http://www.geocities.ws/napoleonic_wargames/kriegsspiel1824periodrulesworddoc.doc) |
| A canister salvo of six 6-pounders nearly equalled a battalion volley | [The War of 1812 Magazine](https://www.napoleon-series.org/military-info/Warof1812/2009/Issue12/c_Artillery.html) |
| Few guns were lost in hard-fought battles, many in a rout: 41 of about 1,200 at Wagram, 180 of 278 Allied guns at Austerlitz | [Wagram, captured](https://www.napoleon.org/en/history-of-the-two-empires/articles/the-battle-of-wagram/), [Wagram, present](https://echoesofbattle.com/blog/battle-of-wagram), [Austerlitz](https://www.napoleonguide.com/battle_austerlitz.htm) |

Other games give guns a defensive shot at a charging enemy: the [Napoleonic Battle Series](https://mmpgamers.com/support/gamersarchive/nbs/NBS_v30_Rules.pdf), [Austerlitz 1805](https://www.rulespal.com/rulebooks/austerlitz-1805.pdf) and [Reglement XXX](https://gamers-hq.de/media/pdf/9f/5b/08/Reglement_rev11__a4.pdf). In [one series](https://grognard.com/download/games/board/v15.pdf) limbered guns that are attacked simply rout.

### Method

1,492 battles from computer-played campaigns, 629 of 1806 and 863 of 1813, were stored at the moment of contact and fought again under each set of rules. Values were chosen on one half of them (747) and compared on the other (745). Longer range was left out on purpose. The levers were quicker handling, more damage and self-defence.

### Result on the 745 comparison battles

| Rules | Share of men hit by artillery | Foot batteries that never fired | Guns lost | Attacker wins |
|---|---|---|---|---|
| Version 1 | 10.8% | 78.9% | 22.5% | 70.9% |
| Self-defence only | 11.1% | 78.2% | 20.4% | 69.4% |
| Damage +50% only | 12.6% | 78.8% | 21.9% | 70.7% |
| Damage doubled only | 14.6% | 78.2% | 21.3% | 70.7% |
| Quicker handling only | 14.1% | 52.5% | 16.5% | 71.3% |
| Quicker handling and self-defence | 15.9% | 51.3% | 14.2% | 70.6% |
| **The same with damage +25% (version 2)** | **17.0%** | **51.7%** | **13.3%** | **71.5%** |
| The same with damage +50% | 18.5% | 51.5% | 13.5% | 71.4% |

- The weakness of version 1 was time, not damage. Four in five foot batteries never fired a shot, because moving and unlimbering cost them two hours and the battle had passed by then. Doubling the damage alone changed little.
- Self-defence alone saves few guns, since half of all lost guns were caught limbered.
- The chosen set is quicker handling, damage +25% and self-defence. Its share of 17% lies between the ordinary and the highest share in the source above.

### Self-defence

In version 1 a battery hit 13 men per gun, only to its front. The rule now doubles this against infantry, gives half to flank and rear, and halves everything against cavalry, which crosses the beaten zone faster. Limbered guns get nothing.

| Charge on eight guns from the front, fresh troops, open ground | Version 1: men lost | Version 2: men lost | Version 2: charge stopped |
|---|---|---|---|
| 500 cavalry | 86 | 112 | never |
| 1,500 infantry | 127 | 232 | never |
| 800 infantry | – | about 200 | 14% |

Twelve guns stop 500 cavalry in 19% and 800 infantry in 69% of the charges. From the rear a battery is practically always taken.

### Limits

- Attacking guns remain weaker than defending ones: the computer does not hold back its infantry for a bombardment.
- In hard-fought battles guns are still lost more often than in history.
- All series are computer against computer.
