# Working in this repository

- Work on a feature branch and open a pull request. Never push to `main`. Never merge without the owner's explicit approval.
- Track open work as GitHub issues.
- Keep the documents in `docs/` and the in-game manual (`src/ui/manual.js`) in step with every rule change.

## Layout rules

- `src/core/` must run in Node without a browser and must not mention any campaign, person or place. A test checks this.
- Every number that shapes play belongs in `src/core/rules.js`. Everything specific to a side or a year belongs in the campaign file.
- All chance goes through `src/core/rng.js` so that a seed reproduces a game.
- The computer opponent may read only its own side's `intel`, never the true positions of unseen troops.
- The build must stay a single file without network access, browser storage or native dialogs.

## Commands

| Command | Purpose |
|---|---|
| `npm run campaigns` | Rebuild all campaign files. Jena first; the drill takes its troop types from it. |
| `npm run build` | Write `dist/index.html`. Add `-- --dev` for readable code. |
| `npm test` | Rules, format, save and full-campaign tests |
| `npm run simulate -- campaigns/jena-1806/campaign.json 16` | Computer against computer; use it before and after any change of balance |
| `node tools/balance.mjs fr normal 20 5000 campaigns/leipzig-1813/campaign.json` | Repeatable series for one side and level; first seed and file are optional (Jena is the default), `-c` adds the course of the mean. Update the balance section of `docs/RESEARCH.md` with the results. A game of 1813 takes 20 to 40 seconds |
| `python3 tools/build_map.py <geodata> campaigns/<id> tools/<id>_towns.py` | Rebuild a map from raw geodata, which is not in this repository |

In the browser, `window.game` is the application, `render_game_to_text()` returns the state as JSON and `advanceTime(ms)` runs animations.
