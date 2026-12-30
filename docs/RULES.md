# Rules

All general numbers come from `src/core/rules.js`. Numbers for a side (march hours, orders, foraging) come from the campaign; the values quoted here are those of 1806 unless another year is named. Section 6 lists what differs in 1813.

## 1. The campaign

### Turn

One turn is one day. The sides move one after the other, in 1806 the French first, in 1813 the Allies. Each formation has the hours from 6:00 to 18:00. After both sides have moved, night falls: armies eat, rest and lose stragglers, and new weather is drawn.

### Orders

The staff can issue a limited number of orders a day: 10 for the French, 7 for the Prussians.

| Action | Orders |
|---|---|
| First activity of a corps that day; all its formations may then move and fight | 1 |
| Patrols by a light cavalry formation (2 hours) | 1 |
| Spies to any place | 1 |
| Destroying a bridge (3 hours, succeeds in 70% of attempts) or repairing one (4 hours, not by mounted troops) | 1 |
| Setting up a field depot | 3 |

### Movement

Hours for one hex of 6.5 km:

| Terrain | Road | Across country |
|---|---|---|
| Plain | 1.8 | 2.8 |
| Hills | 2.1 | 3.5 |
| Woods | 1.9 | 3.6 |
| Wooded hills | 2.2 | 4.4 |
| Mountains | 2.6 | 6.0 |

- Formations of cavalry and horse artillery need 62% of these hours.
- Rain adds 30%. Battle order needs 1.8 times as long, for mounted formations 1.3 times.
- From one hex beside a known enemy to another: 1.5 hours more.
- A stream without a road costs 0.7 hours, a river without a bridge 6 hours (mounted formations 4.2). A great river (the Elbe in 1806, Elbe and Oder in 1813) can only be crossed on a bridge.
- No more than 42,000 men may stand in one hex.
- Marching into an unseen enemy stops the march.

A normal march is 8 hours for the French and 6.5 for the Prussians. Up to 12 hours are possible as a **forced march**, at 4 points of fatigue for each extra hour. Resting for a day removes 22 points, a short march (up to 60% of the normal hours) 8. Fatigue lowers the readiness of the troops in battle, and above 45 points up to 3% of the men straggle every night.

### March order and battle order

| | March column | Battle order |
|---|---|---|
| Speed | full | hours × 1.8, mounted × 1.3 |
| Arrival in battle | piece by piece; the tail may be hours behind the head | all together |
| Before the first shot | stays in column | every unit may be moved up to three hexes and formed freely |

Changing takes 2 hours for the French and 3 for the Prussians, half of that for mounted formations. Troops that retreat fall back into march column. There is no change of order at the moment of contact: whoever is caught on the march fights from the march.

### Supply

Wagons carry supply from base magazines (range 16 points) and from other magazines and field depots (range 12). A road hex costs 1 point, open country 2.2, mountains 3; rain adds 15%. Wagons cross rivers only on bridges.

The line is cut by

1. enemy troops on it, and by hexes beside more than 1,500 enemies unless your own troops stand there;
2. destroyed bridges;
3. **enemy fortresses that are not masked**: the six hexes around them are closed until 2,500 of your men stand beside the fortress. A single closed hex is open while your own troops stand in it.

Within reach of the wagons a formation refills two days of bread a night. A captured enemy magazine fills the bread of the troops that take it, but does not become a magazine of yours; set up a field depot there.

Troops out of reach forage. A hex feeds 11,000 men, plus 5,000 for each size of its town, multiplied by the terrain (plain 1, hills 0.8, woods 0.6, wooded hills 0.5, mountains 0.3) and by the habits of the army (French 1.25, Prussians 0.6). A hex already eaten feeds fewer. What is missing comes from the four days of bread each formation carries. Without bread 3% of the men leave every night and fatigue rises by 10.

### Reconnaissance

| Source | Reach | Result |
|---|---|---|
| Any formation | 1 hex | name and exact strength |
| Light cavalry, 350 or more | 3 hexes | estimate within 20% |
| Light cavalry on patrol | 5 hexes | estimate within 20% |
| Towns that began on your side and are still held | 1 hex | presence only |
| Spies | 3 hexes around any place | about half of what is there; one report in five is wrong in place or number |

Enemy light cavalry of more than 1.6 times your scouts' strength screens troops more than two hexes away: only their presence is seen. Troops that leave your sight remain on the map as an ageing report.

### Fortresses

A garrison never leaves. A fortress can be masked, besieged or stormed. A siege needs 2,500 men and at least 1.1 times the garrison beside it. The daily chance of surrender begins at 10%, grows by 5 points a day, with guns, with a fourfold superiority and with field troops trapped inside, and is divided by the strength of the fortress (1 to 4). In a storm infantry behind the walls counts 2.4 times (strength 1) to 3.8 times (strength 4).

## 2. Meeting the enemy

Formations beside an enemy may attack if they can be in contact by 15:30. Several can attack together, each arriving at its own hour. The defender may slip away if he has a way out, is no garrison and has less than 85 fatigue; the rearguard costs 0.5 to 8%, depending on the cavalry of both sides.

Formations within two hexes (mounted ones three) may **march to the guns** if they can arrive by 16:00. The chance is 15% for each point of the leader's initiative, and 10% more for neighbours.

You can fight the battle yourself or leave it to the staff. Both use the same rules.

## 3. The battle

The field has 24 × 20 hexes of 360 m, cut from the real ground of the campaign hex. One turn is an hour, the attacker moves first, and dusk is at 18:00. A unit moves, changes formation and then fires **or** charges.

### Winning

The defender starts with all objectives. The battle ends when

- one side breaks: its strength has fallen by its breaking share (in 1806 French 46%, Prussians 36%; in 1813 French 44%, Allies 37%; routed units count a fifth, shaken ones about half);
- one side leaves the field;
- night falls: the attacker wins only with more objective points than the defender.

### Formations

| Formation | Moves | Fire, share of men hitting | Close combat | Losses to guns | Losses to musketry |
|---|---|---|---|---|---|
| March column | 4 | 1.5% | 0.8 | ×1.35 | ×1.15 |
| Attack column | 3 | 2.4% | 1.15 | ×1.35 | ×1.1 |
| Line | 2 | 5.5% | 0.92 | ×1 | ×1 |
| Square | 1 | 2.0% | defends only | ×2 | ×1.4 |
| Cavalry column | 8 | – | 0.75 | ×1.35 | ×1.2 |
| Charge line | 6 | – | 1 | ×1.1 | ×1.1 |
| Guns limbered | 4 | – | – | ×1.2 | ×1.2 |
| Guns unlimbered | 0 | yes | – | ×0.6 | ×1 |

### Stone, scissors, paper

- **Cavalry beats infantry** in line or column: a horseman counts 2.6 times in the charge, and 1.8 times more into flank or rear.
- **Infantry in square beats cavalry**: the charge drops to 22%.
- **Artillery beats the square**, which takes twice the losses, and hurts columns.
- **Infantry and cavalry beat artillery** once they reach it: 1.5 and 1.9 times. Guns in battery make them pay with canister first.

Infantry charged in the open tries to form square at the last moment. Good, steady troops usually succeed. A flank attack, fog, or enemy infantry close by makes it much harder.

Woods, villages and fortress walls protect infantry from fire (losses ×0.6, ×0.5, ×0.35) and cut a charge to 40% in woods and 25% in villages and forts. Attacking uphill or over a river weakens both fire and assault. Infantry attacking a flank counts 1.4, a rear 1.7.

### Guns

Men hit per gun and hour at one, two, three and four hexes: 22.5, 12.5, 7.5, 5. Only 12-pounders and heavy fortress guns reach four hexes. Rain cuts artillery to 70% and musketry to 45%. In fog sight is two hexes. No unit can hit more than 30% of its target in one hour of fire.

**Moving and firing.** Guns may move, unlimber and fire in the same hour, as long as the movement points last.

| Guns | Movement points | Unlimbering costs | Hexes in the open before firing | In rain |
|---|---|---|---|---|
| Foot artillery | 4 | 2 | 2 | 1 |
| Horse artillery | 6 | 1 | 5 | 4 |

Limbering up costs the same. Guns in battery cannot move.

**Self-defence.** A battery in position meets every charge with canister before the enemy closes. Men hit per gun:

| Attack from | By infantry | By cavalry |
|---|---|---|
| The front | 26 | 13 |
| Flank or rear | 13 | 6.5 |
| Any side, guns limbered or routed | 0 | 0 |

- The numbers hold for fresh gunners of average quality. Better crews hit more, tired or shot-up ones less, and luck varies the result by up to 40% either way.
- The fire also costs the attackers cohesion. If they fall below 30, the charge stops and the guns are saved; otherwise the charge goes on as usual.
- Example: 800 infantry charge eight fresh guns from the front. The canister hits about 200 of them. In tests this stopped one such charge in seven; twelve guns stopped two in three. 500 cavalry lose about 110 men to eight guns and take them all the same. A battery still needs infantry or cavalry beside it.

### Cohesion

Every unit starts with up to 100 points of cohesion, less if it is tired. Losses, charges and routing neighbours lower it. Below 30 it is shaken and fires at half effect; below 12 it routs (Guards below 5). Unhurt units out of contact recover 9 points an hour. Routed units run for their own edge and may rally if no enemy is near.

### Special abilities

| Ability | Effect |
|---|---|
| Attack column (French line and light) | Close combat from attack column +15%, quick change of formation |
| Linear drill (Prussian and Saxon line) | Volley in line on open ground +12%; 25% weaker in woods and villages, slow change of formation |
| Skirmishers | Musketry +25% (+40% from cover), 30% fewer losses from fire |
| Rifles | Fire over two hexes, at half effect on the second |
| Guard | Routs only when almost destroyed, close combat +20% |
| Grenadiers | Close combat +12% |
| Heavy cavalry | Charge +25% |
| Cuirass | 30% fewer losses in close combat |
| Light cavalry | Scouts on the campaign map, counts double in the pursuit |
| Impetuous | Charge +12%, loses more cohesion afterwards |
| Horse artillery | Six movement points, unlimbers for one: up to five hexes and fire in the same hour |
| 12-pounders | Range four hexes |
| Reluctant ally | Loses cohesion faster after heavy losses |

### After the battle

Some of the lost men return to the ranks: 30% for the winner, 18% for the loser. The loser retreats one hex, if possible towards his supply. Steady cavalry of the winner pursues, up to 30% of the beaten force if it broke. A beaten defender without a way out surrenders.

## 4. The end

In 1806 the French score the points of every town they hold at the end, plus one for each 900 men the enemy lost, minus one for each 900 of their own. Stragglers count half.

What a score means depends on the side you play. The Prussian player is measured against 1806, not against an even war.

| Result | You play the French | You play the Prussians |
|---|---|---|
| Decisive French victory | 215 or more | 240 or more |
| French victory | 180 to 214 | 210 to 239 |
| Indecisive campaign | 150 to 179 | 195 to 209 |
| Prussian victory | 120 to 149 | 165 to 194 |
| Decisive Prussian victory | below 120 | below 165 |

All points are French points. The levels change only the verdict, never the rules or the computer's play. The real campaign would score some 250 to 360 points ([derivation](RESEARCH.md#8-balance)).

In 1813 the score belongs to the Allies: their towns at the end, plus one point for each 2,500 men the French lost, minus one for each 2,500 of their own. Here too each side has a target of its own, one the computer in the player's place reaches in about half the campaigns on normal.

| Result | You play the French | You play the Allies |
|---|---|---|
| Decisive Allied victory | 480 or more | 460 or more |
| Allied victory | 450 to 479 | 415 to 459 |
| Indecisive campaign | 430 to 449 | 390 to 414 |
| French victory | 380 to 429 | 360 to 389 |
| Decisive French victory | below 380 | below 360 |

All points are Allied points. The real campaign would score some 450 to 530 points ([derivation](RESEARCH.md#what-1813-would-score)).

The campaign ends early when a field army has fallen below 18% of its first strength in 1806, or 10% in the much longer campaign of 1813. This counts as a decisive victory of the enemy, whatever the score.

## 5. Difficulty

| Level | Computer's orders | Computer's strength in combat | Its judgement and scouting |
|---|---|---|---|
| Easy | −25% | 92% | often errs, light cavalry sees one hex less |
| Normal | as given | 100% | sound, sees as far as you |
| Difficult | +30% | 112% | sharp, better coordination, light cavalry sees one hex further |

In 1813 "difficult" has values of its own. Against an Allied player the French fight at 125%, otherwise the level is hardly harder than "normal". Against a French player the Allies get 20% more orders (13 a day instead of 11) and fight at 105%, otherwise it can hardly be won.

On every level the computer plays under the fog of war.

## 6. What differs in 1813

The rules are the same. The module "Leipzig, the Battle of the Nations" sets its own values:

| Item | 1806: French | 1806: Prussians | 1813: French | 1813: Allies |
|---|---|---|---|---|
| Moves first | yes | no | no | yes |
| March hours a day | 8 | 6½ | 8 | 6½ |
| Hours to deploy | 2 | 3 | 2 | 2½ |
| Orders a day | 10 | 7 | 19 | 11 |
| Living off the land | 1.25 | 0.6 | 1.1 | 0.8 |
| Breaking share in battle (section 3) | 46% | 36% | 44% | 37% |
| Chance that agents report an enemy corps near the place asked about | 60% | 50% | 40% | 60% |

- The campaign lasts 65 days, from 16 August to 19 October 1813. A hex is 6.5 km wide.
- Points are counted for the Allies (section 4).
- Elbe and Oder can be crossed only at bridges. Whoever holds the bridges decides where the armies meet.
- Saxons, Bavarians, Württembergers and other German contingents of Napoleon, and the Swedes, are "reluctant allies": they lose order faster once they have lost a fifth of their men.
- Bennigsen's army starts at Posen and has to march to the front.
