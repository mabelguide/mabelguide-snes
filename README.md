# mabelguide-snes

[![CI](https://github.com/mabelguide/mabelguide-snes/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mabelguide/mabelguide-snes/actions/workflows/ci.yml?query=branch%3Amain) [![Release](https://github.com/mabelguide/mabelguide-snes/actions/workflows/release.yml/badge.svg)](https://github.com/mabelguide/mabelguide-snes/actions/workflows/release.yml) [![Audit](https://github.com/mabelguide/mabelguide-snes/actions/workflows/audit.yml/badge.svg?branch=main)](https://github.com/mabelguide/mabelguide-snes/actions/workflows/audit.yml?query=branch%3Amain)
Super Nintendo games in [Mabel](https://github.com/mabelguide/mabelguide), a free second screen for PC games: while you
play on the PC, your phone or tablet shows where you are on the map, what you hold, what to do next and a short manual.
Mabel only reads the game: it never changes the game, its files or your saves.

## The games

You need your own cartridge file, and only the version named here is read.

| Game | Your cartridge file | The Map | What else |
|---|---|---|---|
| [The Legend of Zelda: A Link to the Past](plugin/a-link-to-the-past/README.md) | US | The whole overworld and all fourteen dungeons, floor by floor, with chests, keys, locked doors, stairs and heart pieces | Hearts, magic and what you hold; the main story step by step; a short manual |
| [Super Metroid](plugin/super-metroid/README.md) | Japan and US | Seven areas, each room shown once you have been in it, with the enemies in the room, all 100 items, coloured doors, save rooms and bosses | Energy, weapons and suits; the story step by step; a manual with the bosses and enemies you have met |
| [Final Fantasy VI](plugin/final-fantasy-vi/README.md) | US version 1.1, sold as Final Fantasy III | The World Map, and every town, cave and building a room at a time, with ways out, chests, shops and save points | The party, its gear and the bag; the story step by step, with side quests; what each person can do, and the enemies you have fought |
| [EarthBound](plugin/earthbound/README.md) | US | Every town, road, cave and house, with doors, presents and what they hold, telephones, shops and their prices, and the Sanctuaries | Everyone's HP and PP as the meters roll, what each carries and wears, money, the bank and what is in storage; the story step by step; a short manual |
| [Super Mario RPG](plugin/super-mario-rpg/README.md) | US | The whole game's thirty-four places, room by room, with ways out, treasure chests, save blocks and, if you ask for them, hidden chests | The story step by step, with side quests; a manual with each special move and its timed press, and every enemy and its weaknesses; HP, what everyone wears and carries, and coins |
| [Secret of Mana](plugin/secret-of-mana/README.md) | US | Every town, wood, cave and palace, with ways out, chests, weapon orbs and Mana Seeds, and the world seen from above | HP, MP, level and money, weapon levels, orbs and spells; the story in steps with hints; a manual, and every enemy and boss with a way to beat it |

The maps and pictures are made on your own PC from your own file. None are in this repository.

## What has been seen working, and what hasn't

**Nobody has played any of these games through with Mabel beside them yet.** Each was run on a PC in short stretches, and
what could be seen there was set beside what Mabel read:

- **A Link to the Past:** the start of a new game, and saves from a recorded playthrough put in place at several points. Your place,
  hearts, items and the dungeon floors agreed. A key, some rupees, the lamp and a heart piece were earned in the game. No story step was seen
  to tick as it was played.
- **Super Metroid:** the game's own demos, and two saves players shared. Your place, energy, weapons, a door opened and an item taken
  agreed. No boss was beaten, no lift taken and no story step seen to tick in play.
- **Final Fantasy VI:** twelve short runs from two saves we made ourselves. Your place in towns, in a cave and on the World Map, the party, its
  gear, the bag, one chest and the numbers in a fight agreed. No story step or side quest was done in play, and their order comes from
  reading how the game is built.
- **EarthBound:** five short runs from two saves players shared and a new game. Your place, everyone's HP and PP in and out of a fight, bags and
  gear, money, the bank, what is in storage and one present agreed. No story step or Sanctuary was seen to tick in play.
- **Super Mario RPG:** three short runs, and our own play again on a laptop, all in its first hour. Your place, HP in and out of a fight, what is worn and
  carried, coins and the first steps of the story agreed with the game's screen. Everything past Bandit's Way is unseen in play.
- **Secret of Mana:** one five-minute run, from a new game to the stream on its first map: your place and which way you face agreed. HP and money
  read as a new game has them, but neither was on the screen to compare, and it never got as far as the sword. On from there to the way out of the first village it was seen in the emulator's core alone, with one chest and the first four steps
  of the story. The steps after them come from reading how the game is built.

Each game's own page (its name above) says what was run, when, and what is known to be missing or wrong.

## Get it

1. Play in RetroArch with its Snes9x core, on Linux. Other emulators, other cores and Windows aren't supported yet.
2. Have Mabel 2.5.0 or newer on that PC. In its settings (the cog), choose "Add plugin" and give it
   `https://github.com/mabelguide/mabelguide-snes/releases/latest/download/manifest.json`. Mabel checks there for updates.
3. In the same settings, press the game's build button to make its maps from your cartridge file.

## Working on it

```bash
yarn install     # points git at .githooks: a commit runs the check
yarn run check   # typecheck, lint caps, tests (in the core's own sandbox), build, validate, support,
                 # once the machine is quiet: no other Mabel check running, load below 16
yarn check-and-commit -m "feat(game): what changed" <path>...   # the check, then a commit of only those paths
yarn audit:deps  # known advisories and licences of every locked package (needs the network; CI runs it)
```

Each game has a folder: `plugin/a-link-to-the-past/`, `plugin/super-metroid/`, `plugin/final-fantasy-vi/`, `plugin/earthbound/`, `plugin/super-mario-rpg/` and `plugin/secret-of-mana/`. In it are its
live reader (`source.ts`, run by `plugin/live.ts`), what the app shows (`pack.ts`) and what is built from the player's cartridge (`extractor.ts`,
run by `plugin/assets.ts`). `plugin/console/` is the console, and knows no game: its cartridges, tiles and colours, and its processor
and memory, so that a cartridge's own loading routines can draw its maps. What each game promises is in `docs/specs/`.
Agents start at `AGENTS.md`: the skills in `.claude/skills/` are the how-to, `.claude/rules/` the rules they cite, and
`.claude/commands/review.md` the review every release gets.

## Support matrix

What each game gets, from its `plugin/<game>/README.md` (or `plugin/README.md` in a plugin of one
game). `yarn support` checks every one against the built code and fails when this table is out of
date; `yarn mabel-plugin support plugin --built dist/snes --write` rewrites it. In brackets after a build is how it was
checked: "attract" is the game's own demos, watched on the console's emulator, and "unit" claims no more than tests. What else was
run is under Verification in each game's README.

<!-- mabel:support-table:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [The Legend of Zelda: A Link to the Past](plugin/a-link-to-the-past/README.md) | `SNES-THE-LEGEND-OF-ZELDA.AF0D.v0` (unit) | 2D surfaces · multi-floor | pan/zoom, 2D rotate | player (heading+room), enemies (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (side+collectibles) | ref (9), chips, wayfind UI |
| [Super Metroid](plugin/super-metroid/README.md) | `SNES-Super-Metroid.F8DF.v0` (attract) | 2D surfaces · single | pan/zoom, 2D rotate | player (heading), enemies (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (10), chips, hints, wayfind UI |
| [Final Fantasy VI](plugin/final-fantasy-vi/README.md) | `SNES-FINAL-FANTASY-3.8A60.v1` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading), enemies (dots) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (side+collectibles) | ref (9), chips, hints, wayfind UI |
| [EarthBound](plugin/earthbound/README.md) | `SNES-EARTH-BOUND.4048.v0` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading+room), enemies (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (9), chips, hints, wayfind UI |
| [Super Mario RPG](plugin/super-mario-rpg/README.md) | `SNES-SUPER-MARIO-RPG.3BB4.v0` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading+room), enemies (tokens), NPCs (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (7), chips, hints, wayfind UI |
| [Secret of Mana](plugin/secret-of-mana/README.md) | `SNES-Secret-of-MANA.51FC.v0` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading+room), enemies (tokens), NPCs (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (9), chips, hints, wayfind UI |

<!-- mabel:support-table:end -->

## Themes

Each game's look comes from four seed colours sampled from its own screens (`themeFromSeeds` in
`@mabelguide/sdk`). `plugin/theme.test.ts` holds every game's text to 4.5:1, its base dark, its
accent out of the done green, and every two games apart.

## Maps and assets from the player's files

Nothing derived from a game is committed: maps, icons and text are built on the player's PC by
`plugin/assets.ts`, from their own files, when they press Build in Mabel's settings (the cog).
What may be committed is in `.claude/rules/data-licensing.md`. Code ported from another project
is named in `THIRD_PARTY_NOTICES.md`.

## Tests against your own files

Tests that need a game's files (a ROM, an executable, snapshots) run only when their variable is
set, and the normal check skips them. `.env.local.example` lists every variable the repo reads:
copy it to `.env.local` (git-ignored) and fill in your paths.

## Verify routes

`verify/` holds routes that run the game to a known moment and check what Mabel reports
(`mabel-plugin verify verify/<route>.json`); `verify/README.md` describes the files.

## Release

Bump the version in `package.json` and `plugin/manifest.json`, write `release-notes/<version>.md`, then push a `vX.Y.Z` tag.
The release workflow runs the whole check, then uploads `snes-X.Y.Z.zip`, its `.sha256` and `manifest.json`.

## Disclaimer

Mabel is an unofficial, free, open source project. It is not made, endorsed or sponsored by, or
affiliated with, any game's publisher or developer, or any console maker. Game and console names
are trademarks of their owners and are used only to say what Mabel works with. This repository
contains no games, ROMs, or artwork or audio copied from them: maps and pictures are built on your
own PC from your own copy of the game.

If you hold rights in something you think this repository contains, please
[open an issue](https://github.com/mabelguide/mabelguide-snes/issues/new) saying what and where, and
it will be looked at promptly.
