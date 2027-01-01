# A Link to the Past

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [A Link to the Past](README.md) | `SNES-THE-LEGEND-OF-ZELDA.AF0D.v0` (unit) | 2D surfaces · multi-floor | pan/zoom, 2D rotate | player (heading+room), enemies (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (side+collectibles) | ref (9), chips, wayfind UI |

**4 stars: 84%**

Map 21 of 29, Items 8 of 8, Missions 5 of 6, Manual 12 of 14, Chat 2 of 3

Not in this game: 3D tilt (The game is drawn flat, from above, so there is nothing to tilt); Height shading (It is a flat game with no height in its data); Rivals and other players (There are no races against anybody and no other players); Level and experience (There are no levels); Optional bosses (Every boss is on the way to the end); Timeline or best results (The game has no timetable, and no table of best results)

<!-- mabel:game-support:end -->

## Builds & Asset Extraction

The US cartridge, in RetroArch's Snes9x core on Linux, matched by its header and checksum; the maps take
only the file whose sha1 the manifest names. The maps are built on the player's PC from their own
`.sfc` or `.smc` file, with the cog's build button.

- US cartridge: sha1 `6d4f10a8b10e10dbe624cb23cf03b88bb8252973`, from `mabel drive sha1` on the file, 2026-12-29.

The maps are drawn by the cartridge itself: `plugin/console/` runs its own loading routines, the ones the
game draws an area with, and puts the areas side by side. This repo holds names and addresses only: no
pictures, positions, maps, code or text of the game's.

Decomp search (2026-12-29): the game has public disassemblies and a reverse-engineered port. They were
read for facts only (addresses, meanings, formats); no code was taken.

## Map

- **Light World** and **Dark World**, each whole, a pixel of the game to a pixel, or as an outline: walls,
  water, shallows, ledges, holes and what can be lifted.
- **The dungeons**, all fourteen, floor by floor as the game's own pause map lays them out. A part you
  haven't been in is hidden until you have (or until you ask to see it).
- **In a dungeon**: each chest and what it holds, the keys enemies carry or pots hide, the locked doors and
  weak walls, the stairs and where they lead, the way out, and the boss. What you open, take or beat ticks at once.
- **Ways in**: each dungeon's doors on the world outside, opening its map, named once you have been in; and each cave or house with
  something to find in it, once you have been inside, ticked when all of it is found.
- **You**: an arrow where you stand, pointing the way you face. It opens the world you are in.
- **Heart pieces** that lie in the open are pinned, and marked found once your save has them. The one by the Zoras'
  waterfall is marked where the way there leaves the map.
- **People, shops, fairies, games and finds**, at every door that leads to them, each with what it is for. One is named
  once you have been there, or while you are near it in the open.
- **Enemies** near you, where they stand, each drawn as itself, with the health they have left. Tap one for what hurts it
  and how to fight it. A boss has no picture, so his mark is the plain one. In a dungeon only those in the parts of the room you have been in, and one on the room's other level says so.
  In the open, one you haven't met is marked once it has been on your screen. What they throw has no mark, nor has one
  that is still under the sand, the water or the floor, or that passes for a statue, a skull or a bush until it moves.
- **Every fight**, those met again in the last tower and the last of all too: tap one for how it is beaten.
- The dark world isn't named or shown before you have been there.

## Vitals, Inventory, Missions & Reference

Hearts and magic as bars. Rupees, bombs, arrows, heart pieces, and the crystals once you have one. In a dungeon,
its map, compass, big key and small keys, found or not. Then what you hold: equipment, items, bottles by what is in them,
abilities and the pendants. Each heading comes with the first thing under it, and a better thing takes
the place of the one it replaces. Each is drawn as the game's own menu draws it, from your cartridge.

Missions gives the main story in four chapters, step by step, with where to go next. The Map marks the
place of the step you are on. Only the chapter you are in, and those behind you, are named. Then what the game has
beside the story: 18 things to trade for, find or make better, and all 24 heart pieces, each ticked by your save and
named once you have met who or what it is about.

Ref is a short manual in our own words: the story as far as you are, how to play, the moves you can make
and their buttons, what each part of the screen says, who you have met, and what each
thing you hold is for and where it is had, with a button that shows the place on the Map. It lists every enemy, 86 of them,
by the place it lives in: its picture, its health, how hard its touch hits, what hurts it and what doesn't, from your cartridge.

Chat offers a boss's room its question, and others that fit where you are.

## Limitations

- **Not shown:** houses and caves have no map: the arrow waits at the door you went in by. The far corners
  (the Master Sword's grove, the Zoras' waterfall and under the bridge) have none either, and there the arrow goes.
- **Not shown:** traps and machines aren't enemies here. Villagers who only talk have no mark, nor have a few ways in with nothing to find.
- **Not shown:** on a Rat's or Keese's card, how hard its touch hits: both are stronger in the Dark World.
- **Not shown:** a Gibo's health, and its core once it is thrown out: the mark is on the jelly. Nor the pieces knocked off a
  Hokku-Bokku, though they hurt.
- **Not shown:** the last fight is never ticked: the game's save doesn't say it is won.
- **Not shown:** the good bee is no goal in Missions, for once it is let out the save has no word of it.
- **Not shown:** the view below Death Mountain, black here where the game draws distant ground behind it.
- **Not shown:** in Ref, a boss's picture.
- **Not shown:** in Ref, a picture of the buttons: the app has no drawing of this console's pad.
- **Not shown:** in Items, the big key, compass and map of a dungeon you aren't in.
- **Not shown:** on the Map, where to wake the flute's bird: that step says it in words.
- **Can be wrong:** someone in the open is named only while you are near, unless the save has something they gave: the
  game keeps no word of having met them.
- **Can be wrong:** the library and the dark village's chest game are named too once you have been in the house beside
  them: the save has one word for both. Three heart pieces in such caves are named only once you have them.
- **Can be wrong:** an enemy you have met only in the open is “?” again after the title or after Mabel starts anew, until you
  see one: the game keeps no word of having met it.
- **Can be wrong:** beat the castle's wizard without the moon pearl, the book, the bow or the mirror, and his step stays
  unticked until you have them, though the Map has him beaten: Missions would pass them by otherwise.
- **Can be wrong:** Missions gives the crystals in one order. Win them in another and it goes back to the first
  one you skipped.
- **Not supported:** other versions of the cartridge, randomizers and other changed games, and the PC port.
- **Not supported:** other cores than Snes9x, and Windows.

## Verification

- Unit tests on a made-up cartridge and a made-up running game (`plugin/**/*.test.ts`), and both halves
  in the core's own sandboxes.
- Built from the real cartridge (2026-12-29): all 128 screens of both worlds load, and look right.
- Through the app itself (2026-12-29), a daemon of its own and the real game in RetroArch's Snes9x, without
  a screen or sound: the title, Link's house, and the overworld of both worlds. The arrow, hearts, magic,
  rupees, bombs, arrows, every item, bottle and pendant, and the crystals agreed with the game's screen.
- Against a whole recorded game (2026-12-29: work RAM at the end of each of its 13 chapters, from the PC port's
  repository, kept out of this one): in all 14 dungeons the small keys taken less the doors opened are the
  game's own count of keys left, at every chapter's end, with what its player gave himself by a debugging
  command in the Ice Palace added; every beaten boss is ticked and no other.
- What Missions says is next, over the same 13 saves: it only ever moves on, and is the end at the last. Each step
  with a place has its mark there in the maps built from the real cartridge.
- In the app with four of those saves in RetroArch's Snes9x, each put inside a dungeon (Eastern Palace, Castle
  Tower, Thieves' Town, Ganon's Tower): the floor, the room and the arrow agree with the game's screen.
- Every tab at a phone's and an iPad's size, as a new player's browser shows it (2026-12-29): a new game, and recorded
  saves from the start, the middle and the end. Those were put in place; no step was seen to tick as it was played.
- What Missions and Ref say was set beside two written guides that don't draw on each other, and beside the cartridge
  where it has the fact (the order of the three pegs, where the guides differ).
- Earned in the game, by a written recipe of presses followed blind (2026-12-29): the lamp, a small key, 20 rupees and a
  heart piece, whose pin was then marked found. For the key and the rupees Link was first put beside the chest.
- Against the same recorded game (2026-12-31): the heart pieces ticked, less four for each heart made, are the game's own
  count at every chapter's end, and all 24 at the last.
- Against the cartridge (2026-12-31): each person, shop and find stands where its mark is, and whatever opens the Map
  opens it on a mark that is there.
- Enemies, against the real game as it ran (2026-12-31: 164 files of its work RAM, 123 of them from one run on the gaming PC,
  two a second): each one named is one the cartridge puts there, no more of them than it puts there, and none with more
  health than it has. In that run the soldiers by Link's house stood on the screen where the Map would have them.
- Each kind's health against what the game itself gives it as it wakes, in every place it lives (2026-12-31).
- What enemies throw, against the real cartridge's own routines (2027-01-01): each of eleven that throw was left to, and what
  came out is never taken for an enemy. The red Goriya's fire, the red Stalfos' bone and what bosses send out didn't come
  there: those rows are from reading the code alone.
- An Eyegore and a Goriya share a number: in every room with one, the game's own routine says which it is, as the list does.
- Each that passes for a thing, put where it lives in the real cartridge: no mark while he is far off, one once he wakes it.
- What hurts whom: the game's own routine for a hit, asked about every enemy and class of harm (2027-01-01), agrees.
- Every kind that lives in both worlds was drawn in each (2027-01-01): seven are another enemy in the dark one, and have a card
  of their own. Health and touch are what the game gives each as it wakes there.
- **Not yet seen:** an enemy's health going down, or an enemy leaving the Map as it is beaten: no hit landed in that run.
- **Not yet seen:** a whole game played beside the app, and any item but the lamp as it is picked up: the rest were in
  saves edited by hand.
