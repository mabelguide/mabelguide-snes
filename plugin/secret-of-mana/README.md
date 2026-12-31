# Secret of Mana

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [Secret of Mana](README.md) | `SNES-Secret-of-MANA.51FC.v0` (unit) | 2D surfaces · per-room | pan/zoom | player (heading+room) | exits, items, objectives, auto-hide, notes | items (full); missions (side) | — |

**1.5 stars: 31%**

Map 11 of 32, Items 4 of 9, Missions 3 of 8, Manual 0 of 14, Chat 1 of 3

<!-- mabel:game-support:end -->

**The Map, Missions and the reader. Never run on a gaming PC, and never played with Mabel beside it.** What is read was set beside the
game's own screen in the emulator's core alone, from a new game to the way out of the first village ("What the runs proved", below). Every step after the
first four is from the cartridge's own events, and unseen in play. There is no manual yet.

## Builds & Asset Extraction

The US cartridge, in RetroArch's Snes9x core on Linux, matched by its header, its checksum and its version byte; the maps take only
the file whose sha1 the manifest names. They are built on the player's PC from their own `.sfc` or `.smc` file, with the cog's
build button.

- US cartridge, the only version: sha1 `8133041a363e3cc68cedef40b49b6d20d03c505d`, from `mabel drive sha1` on the file, 2026-12-31.

This repo holds names, addresses and formats only: no pictures, maps or text of the game's.

Decomp search (2026-12-31): `jeff-strutb/secretofmana` takes this version apart, and gives its author's own tools and notes away under CC0;
`travismills82/decompiled_secret_of_mana` is a port, MIT in parts and AGPL-3.0 in others. Neither was built here, so nothing says byte for byte
that they are the same program.

| Source | Licence | What was taken |
|---|---|---|
| The player's own cartridge | | Every list and address below was tried on it |
| jeff-strutb/secretofmana | CC0-1.0 for the author's own work | Facts only: where the lists are, how pieces are packed, what the running game keeps where |
| travismills82/decompiled_secret_of_mana | MIT, and AGPL-3.0 for the port | Facts only: the same, a second time |
| Moppu/SecretOfManaRandomizer | LGPL-2.1 | Facts only: which map is which place, beside the doors |
| MatthewCallis/ess-dee-too | None | Facts only: how a save is laid out |
| smkerz/secret-of-mana-hacking | None | Facts only: values of the running game, another time |
| rickparrish/SecretOfManaSaveEditor | None | Facts only: how a save is laid out, a second time |
| black-sliver/som-apworld | EPL-2.0 | Facts only: marks |
| Cyb3RGER/SoM-Open-Mode-Tracker | MIT | Facts only: marks |
| Ch1nguya/SecretOfMana_tools | MIT | Facts only: how text and lists are packed |

No player's guide was read.

## Map

- **53 places with 365 maps, and the world.** The game numbers its maps, and the number is in memory: a map is a floor of its place. Which maps
  make one place is ours, from the doors between them.
- **Render** is the game's own drawing: two layers of pieces, mixed as the screen mixes them. Clouds' shadows and fog, which drift over the ground
  by themselves, are left out.
- **Outline** is the ground the game's own program walks by, and shows what no picture does: the second level under a bridge, stairs, slanting
  edges, and bushes or stones a weapon clears away.
- **How big a map is drawn:** many are laid in a corner of a much larger sheet, so a map is cut to where one can stand and eight squares more.
- **Pins:** the ways out, from the game's own table of doors and the events that open one, by the name of where they lead; ways inside a place are named by
  the floor. A way out the story moves, opens or shuts (21 maps) is marked only while the save says it is there.
- **Chests:** 12 with a mark of their own, ticked once opened, and what is in them. **Weapon orbs:** 21 chests, marked while they stand ("What can be missed", below).
  **Mana Seeds:** where each rests, ticked once at rest. Three people with a gift.
- **The World from Above** is drawn from the tiles the flight shows, with a sign where one comes down at each place.
- **Our own names:** the game names 31 places on its screen. The others (a cave between two towns, a scene's own map) have a plain name of ours.

## Vitals, Inventory, Missions & Reference

HP of everyone there at the top. Then money, and for each of the three while they are there: level, HP, MP and the weapon in hand, by its kind;
how far each kind of weapon is forged, once it is found; and the spells each spirit has given, under the spirit's name.

How many orbs of each kind of weapon were found is counted, from the first on.

**Missions** has the story in 52 steps of ours, in eight chapters: the place, and the one trick worth knowing. Each is ticked by a mark of the save, or by any later
step's; six in the middle can be done in any order. Beside it are the seven Mana Seeds one seals, and two favours that end in a gift. Nobody of the story is
named. No player's guide was read: the steps are from the game's own events.

There is no Ref yet.

### What can be missed

From the cartridge: under the marks of nine moments of the story, every way on foot was followed from every spot one can land at.

- **One place shuts for good with something in it: the Empire's castle.** In it are an axe orb and a whip orb (Room 1) and 1000 GP (Cellars 1). It can be searched until
  one goes into the throne room; the steps before it say so. The other places that shut (the ship in the desert, rooms of scenes and bosses) hold no chest.
- **An orb chest can be lost to another one.** Such a chest stands while fewer than so many orbs of its kind were found, and every orb counts. So an orb had
  from a later place first can shut an earlier chest. Each says until how many it stands; the two in Moogle Village go first, after two orbs of their kind, and the whip's on the
  iron ship after one.
- **The sword's last chest stands in two places** (Tree Palace and Lost Continent), and is one orb: opening either shuts the other.
- **No shop, no spirit and no weapon was found to go away.** What a shop sells is sold somewhere that stays open.
- Not proved: that the tunnels of the Lost Continent can be walked to again once the story is past them. Our search came to them only through a scene.

## Limitations

- **Not tracked:** which weapon orbs were found: the save has a count for each kind and nothing else. A marked orb chest that is gone was opened, or shut by another orb.
- **Not tracked:** the eighth Mana Seed, which nobody can seal, and the last fight: the game saves nothing of it, so the last step stays open.
- **Not shown:** orbs that bosses leave behind or people give, what is worn and carried, how good each is with a weapon or a spirit, a weapon's own name (its
  kind and its level are), enemies, people and shops.
- **Not shown:** the names the player gave. The three are Hero, Girl and Sprite.
- **Can be wrong:** 81 of the 365 maps change with the story, and are drawn as the story first finds them. A wall that has opened since is still drawn shut, in
  Outline too. The ways out on them do follow the save, one mark of the story at a time.
- **Can be wrong:** what ends a step past the first village is read from the cartridge's events and was seen in no run, and so are the seeds and the favours.
- **Can be wrong:** the world is drawn with the sunken land in its purple mist, as it is for most of the game. The land that rises late isn't drawn, though its
  sign is there once visited.
- **Can be wrong:** a sign on the world is where the game's table puts a landing; no landing was seen.
- **Can be wrong:** one way out, in the Pure Land's Temple 3, says only "A way on": it leads to two places, by the story.
- **Can be wrong:** a few doors come out on ground the Outline has as solid, some thirty of a thousand: there the story lays a piece later.
- **Not supported:** the Japanese and European cartridges, translations and randomizers; the collections that hold this game; other cores than Snes9x, and
  Windows.

## Verification

- Unit tests on a made-up cartridge and a made-up running game.
- Built from the real cartridge (2026-12-31): 54 parts, none failed, in 80 seconds in the core's own sandbox, on a 12-core laptop with other work beside it; 11 MB.
- In the app at a phone's and an iPad's size (2026-12-31), fed what was read in the runs: the way home, the world in a flight, and what the three have.
- **Pictures beside the game:** 346 maps were loaded one after another in the emulator's core, and what the screen showed was compared, dot by dot, with our drawing of that
  spot. Half of them agree in 98 dots of 100 or more, 241 in more than 95; the rest of a screen is people, words and drifting clouds. About twenty can't be
  judged: loaded out of the story's order, the game broke off or went on to another map. They were not looked at one by one.
- In the app again for the second part (2026-12-31): three moments of the runs, and three made up from one of them (Moogle Village, the Empire's castle, after the wings).
- Not run on the gaming PC. Mabel itself wasn't open beside the running game. The run is ready: `verify/secret-of-mana-first.steps` goes from a new game to the
  first enemies, with three moments to set beside Mabel. Tried five times with the core alone, every press up to a tenth of a second late and a frame long or short: each time he
  had the sword, stood on the third map and was hit.

What is known, and how:

| What | Where it's from | How sure |
|---|---|---|
| Pieces, blocks, colours, how two layers mix | The cartridge, and the game's own screen on some 320 maps | Good |
| What is solid, free, level, stairs, slanting | The cartridge, and what the running game had of it in memory, the same but on the twenty maps above; a walk by our Outline | Good |
| Doors, and which events use one | The cartridge: every door that leads to another place leads to one that is drawn. One was walked through | Good |
| Which maps make a place, and names of ours | The doors, and other people's lists of map numbers | Fair |
| Where one lands | The cartridge's table for the flight. No landing was seen | Fair |
| What the running game says | Two or more sources that agree, and "What the runs proved" | Good for the first map, fair later |

### What the save keeps

A mark is one of 256 small numbers the save keeps, and most count up with the story.

| What | How many | What the game keeps |
|---|---|---|
| Mana Seeds | 8 | A mark each, 144 to 151: 1 or 2 at rest, 14 and 15 stolen. The eighth can't be sealed |
| Weapon orbs | 8 or 9 a kind | Two counts for each kind: marks 184 to 191 are the orbs found, 192 to 199 how far it can be forged by now. No mark says which orb it was. How often a weapon is forged is kept beside (176 to 183) |
| Weapons | 8 | The second count: 0 is not found, though the pack holds a sword from the start |
| Chests of their own | 12 | A mark each, between 208 and 222: 1 once opened. The whip's is 1 once it stands, and 2 once opened, and the one beside it goes the same way |
| Things people give | 3 looked at | The story's marks: 41 for the thing the king of Kakkara needs and his thanks, 92 for the dwarves' |
| Spells | 42 | A bit each, for whom and which spirit |

### What the runs proved

Snes9x's core on a laptop, with no window and no sound, 2026-12-31, on the cartridge named above: the same core as RetroArch's, driven by a script.
This reader was run over the console's memory, kept every fifteenth of a second in the longer runs, and over single moments beside their pictures.

- `new`: a new game, untouched, to the sword at the stream. Between them the game shows scenes and a flight of its own, told as no place.
- `fight`: on from there, by our Outline: bushes cut, out by the way marked, and a fight with the first enemies.
- `home`: on from there: home to the village, down into the pit, its fight won, the chest in the elder's house, and out of the village for good.
- `three`: the other two brought in and their spells given, by the game's own orders, which we had it follow out of turn. No value counts
  for having been put there; what it did next does.
- `flight`: a flight asked for by us, then flown.

| Group | Run | What agreed |
|---|---|---|
| `place` | all | The title, the list of names and the opening's scenes told as no play; the fallen log, the stream, the way home; the world in a flight |
| `position` | `new`, `fight`, `flight` | He stands where the picture has him, facing his way; the way out was where its mark is; in the flight the spot moved with it, and the game's compass agreed on the heading twice |
| `party` | `fight`, `three` | A hit took HP from 50 to 46, as the meter and the status page said, and another to 42; level 1. With three, HP 50, 45 and 40, and MP 8 and 8. The Girl's Stone Saber took hers from 8 to 4, and the ring said so |
| `money` | `fight` | 0, then 2 GP once an enemy was beaten, as the status page had it |
| `weapons` | `new`, `three` | No sword told of before it was pulled out, though the pack has it; then the sword. Six more, given by the game's orders, by their kinds on the ring |
| `story` | `new`, `fight`, `home` | The first four steps, each next in its turn: the sword (mark 16 at 1), a bush cut (2), the first enemy (3), the pit (6), its fight won (7 to 10), sent away (11). The orb the boss left made the sword's count 1. The chest gave 50 GP and set its mark |
| `spells` | `three` | Each spirit's spells on the ring, in the order and for whom they are listed here |

**Built, not seen in play:** every step after the first four, a seed sealed, an orb chest, a way out that moved, a favour, a level gained, a weapon forged, a landing, a flight out of a cannon, one of the three down or gone, and everything after the
first village.
