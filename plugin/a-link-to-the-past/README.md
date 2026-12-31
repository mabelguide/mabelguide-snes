# A Link to the Past

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [A Link to the Past](README.md) | `SNES-THE-LEGEND-OF-ZELDA.AF0D.v0` (unit) | 2D surfaces · multi-floor | pan/zoom | player (heading+room) | exits, items, objectives, auto-hide, notes | items (full)+gear+game icons; no missions | ref (7) |

**2 stars: 44%**

Map 14 of 32, Items 7 of 9, Missions 2 of 8, Manual 5 of 14, Chat 1 of 3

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
- **Heart pieces** that lie in the open are pinned, and marked found once your save has them.
- The dark world isn't named or shown before you have been there.

## Vitals, Inventory, Missions & Reference

Hearts and magic as bars. Rupees, bombs, arrows, heart pieces, and the crystals once you have one. In a dungeon,
its map, compass, big key and small keys, found or not. Then what you hold: equipment, items, bottles by what is in them,
abilities and the pendants. Each heading comes with the first thing under it, and a better thing takes
the place of the one it replaces. Each is drawn as the game's own menu draws it, from your cartridge.

Missions gives the main story in four chapters, step by step, with where to go next. The Map marks the
place of the step you are on. Only the chapter you are in, and those behind you, are named.

Ref is a short manual in our own words: the story as far as you are, how to play, who you have met, and what each
thing you hold is for and where it is had.

## Limitations

- **Not shown:** houses and caves have no map: the arrow waits at the door you went in by. The far corners
  (the Master Sword's grove, the Zoras' waterfall and under the bridge) have none either, and there the arrow goes.
- **Not shown:** heart pieces dug up or won, and the one in a far corner, have no pin.
- **Not shown:** people, enemies, and what a shop sells.
- **Not shown:** the fights before Ganon's Tower's own boss.
- **Not shown:** the view below Death Mountain, black here where the game draws distant ground behind it.
- **Not shown:** in Ref, enemies, and a picture of the buttons: the app has no drawing of this console's pad.
- **Not shown:** in Items, the big key, compass and map of a dungeon you aren't in.
- **Not shown:** in Missions, what isn't on the way to the end: most heart pieces, the better swords and mails.
- **Not shown:** on the Map, where to wake the flute's bird: that step says it in words.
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
- **Not yet seen:** a whole game played beside the app, and any item but the lamp as it is picked up: the rest were in
  saves edited by hand.
