# Super Metroid

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [Super Metroid](README.md) | `SNES-Super-Metroid.F8DF.v0` (attract) | 2D surfaces · single | pan/zoom, 2D rotate | player (heading), enemies (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (10), chips, hints, wayfind UI |

**4.5 stars: 93%**

Map 21 of 24, Items 8 of 8, Missions 6 of 7, Manual 12 of 14, Chat 3 of 3

Not in this game: 3D tilt (The game is flat, or each place is one painting); Height shading (The ground of the game has no height); Switch floors (No place has a second floor); Floor names as in the game (No place has a second floor); Other floors shown faintly (No place has a second floor); People (There is nobody to meet); Rivals and other players (The game has no races and no rivals); Tap a stair to change floor (No place has a second floor); Level and experience (The game has no levels to gain); Timeline or best results (The game has no timetable)

<!-- mabel:game-support:end -->

## Builds & Asset Extraction

The Japan and US cartridge, in RetroArch's Snes9x core on Linux, matched by its header and checksum; the maps
take only the file whose sha1 the manifest names. They are built on the player's PC from their own `.sfc` or `.smc`
file, with the cog's build button.

- Japan and US cartridge: sha1 `da957f0d63d14cb441d215462904c4fa8519c613`, from `mabel drive sha1` on the file, 2026-12-30.

This repo holds names, addresses and formats only: no pictures, room tables, maps, code or text of the game's.

Decomp search (2026-12-30): two sources give every address and format used here, `snesrev/sm` (MIT; its README names
this same file) and `InsaneFirebat/sm_disassembly` (0BSD). They were read for facts; no code was taken.

## Map

- **Seven areas**, each one map: the game's own rooms from its own tiles, a pixel to a pixel, or as an outline.
- **Render leaves a room out until you have been in it,** and shows all of it once you have. Outline draws the rooms you
  haven't been in too, in grey. Either way their pins wait until you go in.
- **Areas not explored** (a switch in the Map's options, off at first) marks the rooms of an area that you haven't been in,
  once you have been in the area. No page lists or counts them: the game gives its rooms no names.
- **Hidden rooms**, those the game's own map stations don't show, aren't drawn in either way or marked before you have found them,
  unless you choose to see everything.
- **Items**: all 100, each where it lies with the game's own picture, ticked from the save. One in an orb is marked as
  an orb, and its card says what is in it. One inside a block that looks like the others isn't marked, named or
  counted until you have it, or you choose to see everything. A tick is only ever in a room that is drawn.
- **Doors** that need more than a shot, in their own colour, gone once open for good; **save and map rooms**;
  **refills**; **lifts and ways out**, which open the other area's map; **bosses**, ticked once beaten, each with its picture
  and how to beat it once you have been in its room.
- **Enemies**: each one in the room with you, where it is now, drawn with its own picture, with its name and how much
  health it has left. Tap one for what hurts it and what doesn't, and how to fight it. A boss is the same mark as its pin.
- **You**: an arrow where Samus is, pointing the way she faces.

The Map needs a Mabel that draws flat maps with ordinary pictures (MAP-598, in core 2.4.2). An older one draws the
same map on the 3D card.

## Vitals, Inventory, Missions & Reference

Energy as a bar, with reserve, missiles, super missiles and power bombs once you have them; then the suits, beams
and other things you hold, each with the game's own picture. What you have switched off in the game is said in a
row of its own. Each opens the place on the Map where it lies. The bar at the top has the game's own title.

The energy tanks, reserve tanks, missiles, super missiles and power bombs you have found are counted, and each count opens a
list: every one the game has in sight, ticked from the save, each opening its place on the Map.

Missions is the story in seven chapters, in the order most players take it, each step ticked from the save and marked
on the Map while it is next. In another order it still holds: what you have isn't asked for again, and a boss you left
behind is what is next. A step says what you'll want for it, as help: many get there another way. Under it are the four
fights you can leave out, each named once met, and two things the game counts itself: how much you have found, of a
hundred, and your friends getting away at the end.

Ref is a short manual in our own words: the story as far as you are, who is who as you meet them, the buttons, doors, moves
and what each thing is for. Enemies is a page for each of the 73 kinds and the ten bosses, once you have been in a room where it
lives: its picture, health, what its touch costs, what hurts it most, what does nothing to it and whether it can be
frozen, from your own cartridge, with a tip in our words. It can be kept to one area, and opens on yours, or to the bosses.

## Limitations

- **Not shown:** in the lists, one hidden in a block that looks like the others, until you have it.
- **Not shown:** water, fog and lava's surface.
- **Not shown:** Mother Brain as it is once it stands up: its picture is of what is in the glass.
- **Not shown:** a picture for two steps of Missions that are about a place: the glass tube and the golden statues.
- **Not shown:** a finish in under three hours, which the game counts only as it ends.
- **Not shown:** an enemy's bar, until you come into a room, if Mabel was started while you were in it: only what is left
  of its health is known then. Mother Brain never has one, as the game fills hers up again.
- **Not shown:** Ceres's last room, black here: the cartridge has a picture of a fight there, not of the room.
- **Not shown:** each room is drawn one way: Zebes awake, the Wrecked Ship with its power on, and a boss's room as
  it is after the fight.
- **Not shown:** a save station and a refill have nothing to tick, and a door that shuts again keeps its mark.
- **Not shown:** Ceres after you load a save: the game keeps no map of it, so its rooms are hidden again, and at
  "Everything" its boss has no tick.
- **Can be wrong:** a map turned with two fingers is cut off at the edge of its own sheet, so rooms are missing and their pins
  stand on nothing. Turned back, it is whole.
- **Can be wrong:** three small rooms that share all their squares of the game's map with others (two in Crateria, one
  in Maridia) show only while you are in them.
- **Can be wrong:** a far background that moves against the room is drawn as it stands at the room's first corner.
- **Can be wrong:** a step for something many players skip (a beam, the high jump) counts as done once you are past it.
- **Not supported:** the European cartridge, randomizers and other changed games, other cores than Snes9x, and Windows.

## Verification

- Looked at by people who didn't build it (2026-12-31). The project's lead, beside the game's own screen, in an emulator run that
  a program had changed (not the gaming PC, and nobody playing): the display that On screen explains, and enemies' places,
  names and health bars, with one enemy's card. A reviewer, in the app: Controls at a phone's and an iPad's size, Moves and
  four pictures of Chat at a phone's, and the maps of Brinstar, Norfair, Maridia and the Wrecked Ship. The rest of the marks
  rest on tests.
- Looked at by the project's lead, who didn't build them, in the app on files players shared (2027-01-02), at an iPad's and a phone's
  size: Controls with its D-pad opened, and the Map with Areas not explored on. At an iPad's size: Brinstar and Norfair at 8x.
- The pages as they are now, in the app at a phone's and an iPad's size (2026-12-31), fed three files players shared, from the
  middle to the end: Missions, the lists and the way from a list's row to the Map, an item's place, who is who.
- A new game from power-on (2026-12-31), its buttons found and pressed by a program in Snes9x with no window, off the gaming
  PC: the station and its fight, the way back in time, the landing, the lift, the Morph Ball, the first missiles. The pack read
  its memory along the way: each of the four first steps ticked as its thing happened and not before, the counts were
  those on the screen, and the app drew the ship's room and Brinstar with Next at the right place.
- Enemies (2026-12-31), in Snes9x with no window, off the gaming PC: a program put Samus into each of the 200 rooms that has
  somebody in it, three times, with the story at another point each time, and into two of them again to fight. In 4,860 looks at
  the memory every enemy the pack named was of a kind the cartridge puts in that room, and none had more health than its
  kind has. Ten kinds never came up; the unit tests hold those. The Map, a card and the list were then looked at in the app.
- Unit tests on a made-up cartridge and a made-up running game, and both halves in the core's own sandboxes.
- Built from the real cartridge (2026-12-30): all seven areas in 22 seconds in the core's sandbox, 100 items pinned
  (the game's own total), and every area's picture looked at whole.
- In the app at a phone's and an iPad's size (2026-12-30), fed a made-up save: Crateria, Brinstar, Norfair.
- Missions, Ref and Items in the app at six made-up points of a game, from landing to Tourian (2026-12-30), with each
  step's place found in the real cartridge.
- Eleven files of seven saves that players shared (2026-12-30), read through the pack: those said to have every item
  have all 100 item bits set, and none that isn't on the Map. In each, energy, missiles and the rest come to what its
  items give. This checks the save's part of the memory, not where she is. At "Where to go next", no pin of any of them
  is outside a drawn room, but for the one Next points at.
- On the gaming PC (2026-12-30), Snes9x in RetroArch, the title's own ten demos (`verify/super-metroid-demos.steps`),
  no button pressed. The core's own reader found the game's memory 14 seconds after the start and read it each second.
  In 21 pictures the energy, missiles, super missiles, power bombs, area, room, place, way she faces and the screens she had been on were
  those on the screen, and in one demo five missiles went to none. The suits, the Grappling Beam and the X-Ray Scope
  were seen worn or listed where they were read. For this a demo was read as if it were play: Mabel itself shows
  nothing of a demo, and showed nothing. What was read at four of the
  pictures was then drawn in the app, and the arrow stood where she does.
- On the gaming PC (2026-12-30), Snes9x in RetroArch, two saves players shared on zophar.net (number 33686, sha1
  `4187c564c1b94092acc0455af2cfface693d5d9f`, its first file; number 35474, sha1
  `6e9b821552f1e8ff27d70a19e923819b491ffaa6`, its third), with a second Mabel open beside the game at a phone's
  and an iPad's size. The presses were written before each start (`verify/super-metroid-load-save.steps` loads a save).
  - The game's own item page of each, read again on 2026-12-31 beside what the pack makes of the same file: in the second
    save's third file the page has the Spazer alone in grey, and the pack says the Spazer alone is off; in the first the page
    has all lit, and the pack says nothing. Switching one on or off while Mabel watches hasn't been seen.
  - Loaded from the title: energy 782 of 799, 200 in reserve, every count, and every beam, suit and other thing
    held, as on the screen and the game's own item page. The pause screen was told from play.
  - A yellow door opened with a power bomb: its bit was set and its mark went from the Map. Through it, the next room
    was drawn as she came in. Hits took her from 399 energy to 304. She took the power bombs there: the count went from 35 to
    40 of 40, the item's bit was set, and it ticked on the Map.
  - The first save put, by us, at two other save rooms of the game's: Brinstar, where the game's map crosses out Kraid,
    beaten in what was read; and Norfair, whose map station she hadn't used, where the game showed only rooms she had been in.
- The boss pictures, the title at the top, the bosses in the list of enemies, a boss's card on the Map, the pictures of the
  steps, the fights you can leave out and what is switched off (2026-12-31): looked at in the app at a phone's and an iPad's
  size by who built them, fed shared saves and made-up points of a game, and by nobody else yet.
- **Built, not seen in play:** a thing being switched off, the last fight's own beam, a fight of the four ticking, the enemies on the Map beside the running game, a boss or a map station's mark being made, what has happened in the story, a step
  of Missions past the first four ticking, the reserve being used, and the Items, Missions and Ref pages beside the running game.
