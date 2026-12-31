# EarthBound

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [EarthBound](README.md) | `SNES-EARTH-BOUND.4048.v0` (unit) | 2D surfaces · per-room | pan/zoom | player (heading+room) | exits, items, objectives, POIs, auto-hide, notes | items (full)+gear; missions (side) | ref (1) |

**2 stars: 35%**

Map 12 of 32, Items 5 of 9, Missions 3 of 8, Manual 1 of 14, Chat 1 of 3

<!-- mabel:game-support:end -->

**Nothing of the running game is shown yet.** What the reader reads comes from sources alone, and no run has set it beside the
game's screen. The maps, the story's steps and the manual are built and can be looked at; where he is, the party, money, things
and what is ticked stay off until a run has proved them ("What the runs proved", below).

## Builds & Asset Extraction

The US cartridge, in RetroArch's Snes9x core on Linux, matched by its header, its checksum and its version byte; the maps take only
the file whose sha1 the manifest names. They are built on the player's PC from their own `.sfc` or `.smc` file, with the cog's
build button.

- US cartridge, the only version: sha1 `d67a8ef36ef616bc39306aa1b486e1bd3047815a`, from `mabel drive sha1` on the file, 2026-12-31.

This repo holds names, addresses and formats only: no pictures, maps or text of the game's.

Decomp search (2026-12-31): `Herringway/ebsrc` is a disassembly that builds this version, without a licence;
`monofuel/decompbound` is a port to C under MIT. Neither was built here, so nothing says byte for byte that they are the same program.

| Source | Licence | What was taken |
|---|---|---|
| The player's own cartridge | | Every list and address below was tried on it |
| monofuel/decompbound | MIT | Code: the unpacker and how a block is drawn, rewritten (`THIRD_PARTY_NOTICES.md`). Facts: where the running game keeps things |
| clickysteve/Oh-Mother-Earthbound-Save-File-Editor | MIT | Facts only: how a save is laid out, a second time |
| Herringway/ebsrc | None | Facts only: where the lists are, what the bytes and orders mean, the marks' numbers |
| pk-hack/CoilSnake | GPL-3.0 | Facts only: how the world is laid out, a second time |
| iSynic/earthbound-decomp-codex | MPL-2.0 | Facts only: the running game's values, a third time |

No player's guide was read: the steps are written from which script on the cartridge sets each mark, and from knowing the game.

## Map

- **The whole world is one sheet** in the game: towns, roads, caves and every room of every house. The builder cuts it into 149 places
  with 380-odd floors, each drawn alone from the game's own blocks.
- **Which place he is in.** The game keeps no name or number for it, only which tiles and colours are loaded and where on the sheet he
  stands. So a place here is all that is drawn with one set of tiles and colours, and each of its rooms is a floor. A kind of house
  that several towns share (a hospital, a drugstore) is one place with a floor for each town.
- **Render** is the game's own drawing. **Outline** is the ground, water, what stands in the way, and doors.
- **Whether he is in play.** Somebody has to be led: the game's list of saves has each of them in memory by turns, with nobody led.
  Where that is kept is from ebsrc and decompbound, which agree.
- **Pins:** ways out, presents (what is in one waits for a tap), telephones, shops with what they sell and for how much, healers, cash
  machines, the eight Sanctuaries, and where Next is done. Ordinary houses are a kind of their own, off at first.
- **Our own names:** houses the game has no name for are called by what they are, and a room by where it lies in its place. Where nothing
  tells rooms apart (the Monkey Caves, the Pyramid, Stonehenge Base, the Monotoli Building) they have a number of ours.

## Vitals, Inventory, Missions & Reference

HP of whoever is led, at the top. Then money on hand and each of the four while they walk with him: level, HP, PP, what they wear and what they
carry, by the game's names; then the bank and what is with Escargo Express.

**HP in a fight.** The meter rolls. The game keeps two numbers for each person: the one the meter shows, and the one it rolls to. The
one shown is the one read here, so that it is the number on the screen. Which is which is from the sources, and is the first thing a run is to prove.

Missions is the story in 8 chapters of short steps, with the eight melodies under Side Quests. Ref has How to Play.

## Limitations

- **Not tracked:** everything read from the running game, until a run has proved it, as said at the top.
- **Not shown:** two things alike in one person's bag show as one.
- **Not shown:** enemies, people, a list of PSI, ills, the names the player gave, and pictures of things: the game has none.
- **Not shown:** at the very end the game doesn't save, so the last step never ticks.
- **Can be wrong:** 28 of the 2,560 squares the sheet is divided into hold pieces of more than one room of the same place. There the
  Map can show the room beside the one he is in.
- **Can be wrong:** a floor is found by where he stands, and for most of a second after a door the last place stays.
- **Can be wrong:** a picture is of one moment of the story: Onett by day, Threed with its dark sky even once that has gone. Bridges and
  blocks that change with the story are drawn one way.
- **Can be wrong:** the order of the steps comes from the cartridge's scripts. No step was seen to tick in play. Where the game leaves
  the order open, the steps have one.
- **Can be wrong:** a present in a place the story has shut for good stays a present not opened.
- **Not supported:** the Japanese cartridge, translations and randomizers; other cores than Snes9x, and Windows.

## Verification

- Unit tests on a made-up cartridge and a made-up running game.
- Built from the real cartridge in the core's own sandbox (2026-12-31): 149 places, none failed, in 69 seconds on a 12-core laptop; 8 MB.
- In the app at a phone's and an iPad's size (2026-12-31), fed made-up states.

What is known, and how:

| What | Where it's from | How sure |
|---|---|---|
| Maps, colours, blocks, packing | The cartridge: every place builds; the pictures looked at are whole | Good |
| Doors, people, presents, shops, prices, Sanctuaries | The cartridge: every door that leads to another place leads to one that is drawn | Good |
| Names of things, and where each is worn | The cartridge, held by a test | Good |
| The story's marks and their order | The cartridge's scripts: which person or spot sets each | Fair |
| What an enemy is weak to, in the steps | The cartridge's list of enemies | Good |
| What the running game says | Three sources that agree. Nothing seen on a screen | Not proved |

### What the runs proved

No run yet. A value is read out here, and shown, once a run has it beside the game's own screen.

| Group | Run | What agreed |
|---|---|---|
