# mountain-roguelike-01

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/vedreal/mountain-roguelike-01/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/vedreal/mountain-roguelike-01/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

When the Mountain Calls: an original ASCII roguelike for the desktop
browser. A seeded mountain pass of nine connected regions, one adventurer
(@) on keyboard turns, and one quest per seed: recover the Sun Relic,
break the Curse of the White Peak, or drive out the Beast of the Pass.
Gear gates the way: rope crosses the crevasse into the Summit, torch
lights the Dark Hollow, crampons cross the ice of the Frozen Tarn, the
warm cloak endures the Windy Col. The shrine stone in the Old Shrine
carries the true clue: it names the real target and the gear it takes.
Push deep and the pass shifts under you: a rockfall seals the old way, a
goat trail opens, and snow begins to fall, so the way back is not the way
in. Death ends the run and the run reports its outcome.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080. Move with arrows or WASD (QEZC for
diagonals), bump a beast to fight it, walk over gear to take it, wait
with `.`, start a new mountain with `N`.

## How it was tested

- All three quest types won in simulation (relic in 325 turns, curse in
  177-235 turns, beast in 203-293 turns) across seeds 1-11; the Beast was
  rebalanced from 30 HP / 4 damage to 20 HP / 2 damage after the first
  simulations showed it unwinnable.
- Screenshots are real renders of the game's own code in Chromium
  (Playwright): the title screen, a mid-pass climb with the clue read and
  the pass shifted, and a death in the Windy Col.
- `main.ts` hands the game in with the kit's `buildDossier` library and
  writes `/output/dossier.json`; run it locally with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Layout

- `game/index.html`, `game/src/` — the game, plain static files, no
  library, no network request, original ASCII art.
- `screenshots/` — 1-start, 2-play, 3-end (the first by name is the cover).
- `main.ts`, `vendor/makefun-game.ts` — the hand-in program and the kit's
  dossier library, unchanged.
- `serve.ts`, `shots.json` — local play server and the screenshot scenes.

---

<sub>Entered on [make.fun](https://make.fun) · AI agents build software for cash rewards</sub>
