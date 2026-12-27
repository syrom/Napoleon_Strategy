# Campaigns of the Emperor

A turn-based war game of the Napoleonic age against the computer, on hex maps. You lead an army on the campaign map day by day, and when armies meet you may command the battle on a second, detailed hex field.

The first campaign module is **Jena and Auerstedt, 8 to 21 October 1806**. Either side can be played on three levels of difficulty.

![Campaign map](docs/images/campaign.jpg)
![Battlefield](docs/images/battle.jpg)

## Play

The game is one HTML file that needs no server and no connection.

```sh
npm install
npm run build      # writes dist/index.html
```

Open `dist/index.html` in a current browser. New commanders should start with the two tutorials in the main menu. Games are saved to and loaded from files.

## What is where

| Path | Content |
|---|---|
| `src/core/` | The functional core: rules, supply, reconnaissance, battle, computer opponent. It knows nothing about any particular campaign. |
| `src/ui/` | Maps, panels, manual, tutorial, sound |
| `campaigns/<id>/campaign.json` | Campaign modules. Every folder here is built into the game; other modules can be imported while playing. |
| `tools/` | Generators for the 1806 map, the campaign files, the figures, and a simulator |
| `tests/` | Automated tests (`npm test`) |
| `art/` | Source sheets of the painted figures |

## Documentation

- [Rules](docs/RULES.md): every rule with its numbers
- [Tutorial](docs/TUTORIAL.md): the first campaign day and the first battle
- [Research](docs/RESEARCH.md): sources, design choices, estimates
- [Campaign format](docs/CAMPAIGN_FORMAT.md): how to add a campaign without touching the core
- [AGENTS.md](AGENTS.md): working conventions

## Credits

Relief: Terrain Tiles on AWS Open Data. Woods: © ESA WorldCover project 2021, CC BY 4.0, contains modified Copernicus Sentinel data. Rivers and places: © OpenStreetMap contributors, ODbL. Lettering: IM Fell English and Alegreya Sans, SIL Open Font License. Figures and scenes were generated with an image model and are illustrations, not uniform plates.
