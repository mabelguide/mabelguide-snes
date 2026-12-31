# Secret of Mana

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [Secret of Mana](README.md) | `SNES-Secret-of-MANA.51FC.v0` (unit) | 2D surfaces · per-room | pan/zoom | player (heading+room) | exits, notes | items (full); no missions | — |

**1 star: 20%**

Map 8 of 32, Items 4 of 9, Missions 0 of 8, Manual 0 of 14, Chat 1 of 3

<!-- mabel:game-support:end -->

**The Map and the reader, a first part. Never run on a gaming PC, and never played with Mabel beside it.** What is read was set beside the
game's own screen in the emulator's core alone, in the game's first quarter of an hour ("What the runs proved", below). There are no story
steps, chests, orbs or manual yet.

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
  the floor.
- **The World from Above** is drawn from the tiles the flight shows, with a sign where one comes down at each place.
- **Our own names:** the game names 31 places on its screen. The others (a cave between two towns, a scene's own map) have a plain name of ours.

## Vitals, Inventory, Missions & Reference

HP of everyone there at the top. Then money, and for each of the three while they are there: level, HP, MP and the weapon in hand, by its kind;
how far each kind of weapon is forged, once it is found; and the spells each spirit has given, under the spirit's name.

There are no Missions and no Ref yet.

## Limitations

- **Not shown:** the story, chests, weapon orbs, Mana Seeds, what is worn and carried, how good each is with a weapon or a spirit, a weapon's own name (its
  kind and its level are), enemies, people and shops.
- **Not shown:** the names the player gave. The three are Hero, Girl and Sprite.
- **Can be wrong:** 81 of the 365 maps change with the story, and are drawn as the story first finds them. A wall that has opened since is still drawn shut, in
  Outline too.
- **Can be wrong:** the world is drawn with the sunken land in its purple mist, as it is for most of the game. The land that rises late isn't drawn, though its
  sign is there once visited.
- **Can be wrong:** a sign on the world is where the game's table puts a landing; no landing was seen.
- **Can be wrong:** where the story picks between several doors, the way says only "A way on".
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
- Not run on the gaming PC. Mabel itself wasn't open beside the running game.

What is known, and how:

| What | Where it's from | How sure |
|---|---|---|
| Pieces, blocks, colours, how two layers mix | The cartridge, and the game's own screen on some 320 maps | Good |
| What is solid, free, level, stairs, slanting | The cartridge, and what the running game had of it in memory, the same but on the twenty maps above; a walk by our Outline | Good |
| Doors, and which events use one | The cartridge: every door that leads to another place leads to one that is drawn. One was walked through | Good |
| Which maps make a place, and names of ours | The doors, and other people's lists of map numbers | Fair |
| Where one lands | The cartridge's table for the flight. No landing was seen | Fair |
| What the running game says | Two or more sources that agree, and "What the runs proved" | Good for the first map, fair later |

### Counted, for later

Nothing of this is shown yet. A mark is one of 256 small numbers the save keeps, and most count up with the story.

| What | How many | What the game keeps | Can it be missed? |
|---|---|---|---|
| Mana Seeds | 8 | A mark each, 144 to 151: 1 once its scene is over, another value later | No: each belongs to the story |
| Weapon orbs | 8 or 9 a kind | Two counts for each kind (marks 184 to 191, and 192 to 199), both raised by every orb. No mark says which orb it was. How often a weapon is forged is kept beside (176 to 183) | Not known for all. Six chests with an orb stand for as long as that kind's count is low, so what they hold can be had later. Most orbs come from chests the bosses leave |
| Weapons | 8 | The same count: 0 is not found, though the pack holds a sword from the start | Not known |
| Chests that stand on a map | 9 found so far, beside those six | A mark each, between 208 and 221, in the list of things that stand on a map | Only where the story shuts the place. Not worked out: the Empire's castle comes first |
| Things people give | Not counted | The story's marks: some people are only there between two values of one | Yes, some: which, isn't worked out |
| Spells | 42 | A bit each, for whom and which spirit | Not known; no spirit is seen to go away |

### What the runs proved

Snes9x's core on a laptop, with no window and no sound, 2026-12-31, on the cartridge named above: the same core as RetroArch's, driven by a script.
This reader was run over the console's memory, kept every fifteenth of a second in the longer runs, and over single moments beside their pictures.

- `new`: a new game, untouched, to the sword at the stream. Between them the game shows scenes and a flight of its own, told as no place.
- `fight`: on from there, by our Outline: bushes cut, out by the way marked, and a fight with the first enemies.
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
| `spells` | `three` | Each spirit's spells on the ring, in the order and for whom they are listed here |

**Built, not seen in play:** a level gained, a weapon forged, a landing, a flight out of a cannon, one of the three down or gone, and everything after the
first fight.
