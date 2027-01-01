# Final Fantasy VI

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [Final Fantasy VI](README.md) | `SNES-FINAL-FANTASY-3.8A60.v1` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading), enemies (dots) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (side+collectibles) | ref (9), chips, hints, wayfind UI |

**3.5 stars: 79%**

Map 19 of 29, Items 8 of 9, Missions 5 of 7, Manual 13 of 14, Chat 2 of 3

Not in this game: 3D tilt (The game is flat, or each place is one painting); Height shading (The ground of the game has no height); Rivals and other players (The game has no races and no rivals); Timeline or best results (The game has no timetable)

<!-- mabel:game-support:end -->

## Builds & Asset Extraction

The US cartridge, sold as Final Fantasy III, version 1.1, in RetroArch's Snes9x core on Linux, matched by its header, its
checksum and its version byte; the maps take only the file whose sha1 the manifest names. They are built on the player's
PC from their own `.sfc` or `.smc` file, with the cog's build button.

- US cartridge, version 1.1: sha1 `057ada1c641e3e0b3ca34e6e4f4eb1b05a87143a`, from `mabel drive sha1` on the file, 2026-12-30.

This repo holds names, addresses and formats only: no pictures, maps, code or text of the game's.

Decomp search (2026-12-30): one full disassembly, `everything8215/ff6`, builds this version; no source in C. Its build
target for version 1.1 has the CRC32 of the file above (`C0FA0464`). It was not built here, so nothing says byte for byte that it is
the same program.

| Source | Licence | What was taken |
|---|---|---|
| The player's own cartridge | | Every list and address below was tried on it |
| everything8215/ff6 | GPL-3.0 | Facts only: where the lists and the running game's values are, what the bytes mean, the packing |
| everything8215/ff6tools | GPL-3.0 | Facts only: the same lists, a second time |
| ff6wc/WorldsCollide | MIT | Facts only, and it is for version 1.0: doors, chests and shops, a third time |
| Saves of our own | | Made from the cartridge's starting values for the runs on the game: nobody's play is in them |

Our own words (manual, steps, hints, what a thing does) were held against one guide, and share no run of six words with
it. The check asks for three; the other two were not had. The facts in them come from the cartridge.

## Map

- **Many rooms, one sheet.** The game lays a building's or cave's rooms side by side on one sheet, with the dark between. Each is
  a place of its own here: the Map shows the one he is in and nothing of the rest, and a room he hasn't been in stays
  unnamed. The builder finds the rooms on the cartridge and the reader finds them the same way in the game's memory.
- **A save opened midway** knows 209 of the 544 rooms by what was done in them: a chest opened, or a mark of the story that is set there
  alone. Somebody who walked through and did neither is not known to have been there.
- **Render** is the game's three layers with their colours added as the game does. **Outline** is the ground, what stands
  in the way, and the doors.
- **World Map**: each world, 4096 by 4096 pixels from straight above.
- **Pins:** ways out, chests, save points, shops. A castle that moves is marked where it is.
- **The story's pins:** where the next step ends; whoever is fought, with their picture and how to beat them, once he has come to
  it; and each errand, lost friend and dragon, once it can be done. Each spot is one the cartridge's own scripts use.
- **Whoever he fights**, in a row before him while the fight lasts: the game's name, the HP each has left, and a card with its
  picture, what it is weak to and how to beat it. A fight has no place of its own on a map, so the row is ours.
- **People** who have something to say, where the game first stands them. This layer is off until he turns it on.
- **Our own names:** 190 rooms have none in the game (the airship, places only the story leads to). `areas.ts` names their
  maps by what they are part of, from the doors, scripts and people in them.

## Vitals, Inventory, Missions & Reference

HP of whoever is led, at the top. Then the party with faces, level, HP, MP, gear and esper; the espers; and the bag by kind, each
thing by name. A tap on "What your things do", "Espers and what they teach" or "Spells learned" lists only what is held,
with the game's signs and in its own words, read from the player's cartridge.

A tap on a thing says what it is good for, in our words, with its power or defense; whether shops, chests or enemies have
it; the towns that sell it now, of those the story lets him go to; a chest left closed on the way; and, once bets can be made, what
to bet for it. "Show on map" opens the shop or the chest. Every shop's goods are followed as the story changes them.

Chat offers questions that fit the moment: how to beat whom he fights, by name; one of its own at ten moments where players get stuck
or can't come back; what a shop he stands in has for him; and espers, bets, levels and GP. At nineteen moments
the AI is given hints of our own to answer with, as far as the hint style chosen goes: a nudge, the trick, then what to do.

The level bar says how much experience whoever leads needs for the next level.

Missions is the story in 14 chapters of short steps. While the party is in three, Next follows whoever is led. Where the
game leaves the order to the player, Next says so, and who and where is under Side Quests.

Ref is a short manual: the story, which grows as the save does; who is who, with their faces, once he has met them; the buttons, on a picture of the
pad;
a fight's windows explained on a picture made from the cartridge; how to play; what each person can do; the Blitz presses; the
story's fights by the step they are in; and the enemies already fought.

## Limitations

- **Not shown:** the current between the worlds, and ways in the story opens by other scripts than the usual one.
- **Not shown:** in a save opened midway, that he was in Mt. Crescent, Baren Falls, Phantom Forest, Owzer's House, the Colosseum, a chocobo
  stable or most shops and inns: the save keeps no sure mark of it. Each counts once Mabel sees him there.
- **Not shown:** mist, clouds and branches that go by in front of a place: they would hide it. Moving water and lights stand still.
- **Not shown:** where somebody has walked to since, how far a spell is learned, who knows which, the names the player gave.
- **Not shown:** once their fight is over, about 30 enemies the save keeps no mark for and no step tells of, those of the last
  fights among them: Ref forgets them again.
- **Not shown:** a mark for six steps with no one spot (the three roads, the last tower with three parties), three of the story's fights, and two
  errands that are met by chance.
- **Not shown:** among the people to talk to, eight who stand where a step, a fight or an errand has its own mark.
- **Not shown:** of what no shop sells, chests in places one can't go back to, and what somebody hands over. Who can steal it is on the enemy's card.
- **Not shown:** a picture of GhostTrain: the game draws that train as part of the fight's background, and the enemy's own drawing is empty.
- **Not shown:** a picture for each thing: the game has one for each kind, a sword or a ring, so Items has their names.
- **Can be wrong:** an enemy's HP goes down up to a second before the game shows the number: it has done the sum by then.
- **Can be wrong:** not seen in play, on the Map: a fight of the story, an enemy that joins or hides, one that turns into another, an attack
  from behind, and how far apart they stand on a world's map. What the cartridge's own code does then is what the reader follows.
- **Can be wrong:** how far the next level is comes from the cartridge's table: it was not held against the game's own page.
- **Can be wrong:** at the very end the game doesn't save, so its last step never ticks.
- **Can be wrong:** two of the story's fights, both up in the air, come seconds after the only
  mark the game sets for them: their enemies are in Ref, and Next moves on, a moment before they are beaten.
- **Can be wrong:** the weapon shops of Jidoor and Maranda can read "What's here, not seen yet" until somebody has joined whose name is
  part of a thing's they sell. It waits for the core (mabelguide/mabelguide#1432).
- **Can be wrong:** a far sky lies as it is seen from the middle of the room.
- **Can be wrong:** scripts change the tiles of 126 maps. On 7 of them a change can join or cut a room, and the Map then has no
  picture for it until he leaves.
- **Can be wrong:** somebody who knows no spell has MP here; the game's own menu leaves it out.
- **Can be wrong:** HP and MP are left out for a second or two as a fight ends.
- **Can be wrong:** a chest in a place the story has shut for good stays a chest not opened: a pin can't say it is missed.
- **Can be wrong:** what an item is good for is our reading of its record on the cartridge, and was not tried in play. Nor were the questions and hints in Chat.
- **Not supported:** the Japanese cartridge, version 1.0, the PlayStation and later versions, translations and randomizers.
- **Not supported:** other cores than Snes9x, and Windows.

## Verification

- Unit tests on a made-up cartridge and a made-up running game, and both halves in the core's own sandboxes.
- Built from the real cartridge in the app's own sandbox (2026-12-30): both worlds, 544 rooms, the pictures and the lists,
  372 parts, none failed, in 73 seconds on a 12-core laptop; 20 MB.
- The rooms found on the cartridge and in made-up memory with the cartridge's own tiles are the same, all 544.
- In the app at a phone's and an iPad's size (2026-12-30), fed made-up states and states kept from the runs below.

What is known, and how:

| What | Where it's from | How sure |
|---|---|---|
| Maps, layers, colours, tile behaviours, packing | The cartridge: all 415 maps unpack, and every picture was looked at | Good |
| Doors, chests, people, triggers, shops, names of places | The cartridge: every chest lies in a room, and all but 3 of the doors between rooms lead to one | Good |
| Names, pictures and numbers of enemies, espers, things and spells; who comes where; what each shop sells and when | The cartridge: 424 pictures looked at, none of them noise | Good |
| The story's marks and their order | The cartridge: its scripts followed from everybody and every spot that starts one. Each step but the last, which the game never saves, has a mark that something in play sets | Good; the order not yet on a whole playthrough |
| Which script leaves a friend behind for good | The cartridge: one place in it alone sets that mark | Good |
| Guests' names and faces | The cartridge's own list of names; the faces of two of them beside the game's menu | Good |
| What the running game says | "What the runs proved" | Good |

### What the runs proved

Twelve runs on the gaming PC, 2026-12-30, 20:47 to 21:14: RetroArch's Snes9x, silent and without a screen, from two saves of our own that
the game's list of saves took. The core attached by the id above, and this reader ran beside it, a look a second. A thirteenth, 2027-01-01, for the enemies of a fight. Each value
below was read as the game's screen showed it. The presses are in `verify/final-fantasy-vi-<run>.steps`. What is in `evidence.ts` is what is named here.

| Group | Run | What agreed |
|---|---|---|
| `place` | `load-save`, `chocobo`, `more`, `second` | Three towns, a stable, a cave, both worlds; in and out of them; the menu, a fight and the title told apart |
| `position` | `load-save`, `chocobo`, `second` | Walks in a town and by a chest, the arrow on his tile of the built map |
| `worldPosition` | `load-save`, `fly`, `chocobo` | On foot, in the airship and on a chocobo: over the same ground, and the way he went, turns and the world's edge too |
| `party` | `load-save`, `more`, `fight` | Who, level, HP, MP, two guests among them. In a fight, HP as the screen had it at each picture |
| `experience` | `fight` | "Got 181 Exp. point(s)" on the screen, and 22,832 went to 23,013. The levels' steps are the cartridge's: all 45 people in our saves have a level that fits them. The game's own "to the next level" was not on a screen |
| `gil` | `chocobo`, `fight` | A ride paid, a fight won |
| `playtime` | all | The menu's hours and minutes |
| `items` | `load-save`, `more` | The bag's page; one more out of a chest |
| `espers` | `more` | The game's page of them |
| `gear` | `fight`, `more` | The Equip and Relic pages of one person each |
| `foes` | `foes` (2027-01-01) | Two fights: two Iron Fists and two Mind Candies, then four Mind Candies. Who, how many and their HP at the start; 82 on the screen took one from 83 to 1; each that fell was gone; nothing of the first fight in the second |
| `spells` | `more` | Learned to the end counts, 40% doesn't |
| `met` | `fight` | The game set one mark as a fight was won: the battle with the very enemies on the screen |
| `chests` | `more` | The game set one mark as a chest was opened: that chest's |
| `story` | `load-save`, `chocobo` | The marks the game sets by itself for which way he faces and for a press, at their numbers. **Not the story's order** |

Not seen in a run: a guest in a fight, MP spent in one, a party in three, and any step or errand done in play.
