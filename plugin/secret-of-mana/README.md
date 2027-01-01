# Secret of Mana

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [Secret of Mana](README.md) | `SNES-Secret-of-MANA.51FC.v0` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading+room), enemies (tokens), NPCs (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (9), chips, hints, wayfind UI |

**3.5 stars: 79%**

Map 19 of 30, Items 7 of 9, Missions 4 of 7, Manual 13 of 14, Chat 3 of 3

Not in this game: 3D tilt (The game is flat, or each place is one painting); Rivals and other players (The game has no races and no rivals); Timeline or best results (The game has no timetable)

<!-- mabel:game-support:end -->

**The Map, Missions and the reader. Run once on a gaming PC, for five minutes on the first map, and never played with Mabel beside it.** On that map
his place and heading were set beside the game's own screen; HP and money read as a new game has them, with neither on the screen. The rest was set beside the
screen in the emulator's core alone, from a new game to the way out of the first village ("What the runs proved", below). Every step after the
first four is from the cartridge's own events, and unseen in play. The buttons of the manual were pressed in the emulator's core alone.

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
| Ch1nguya/SecretOfMana_tools | MIT | How text and lists are packed; `sprites.ts` puts an enemy's or a person's drawing together as its tools do (`THIRD_PARTY_NOTICES.md`) |

No player's guide was read.

## Map

- **53 places with 369 maps, and the world.** The game numbers its maps, and the number is in memory: a map is a floor of its place. Which maps
  make one place is ours, from the doors between them.
- **Render** is the game's own drawing: two layers of pieces, mixed as the screen mixes them. Clouds' shadows and fog, which drift over the ground
  by themselves, are left out.
- **Outline** is the ground the game's own program walks by, and shows what no picture does: the second level under a bridge, stairs, slanting
  edges, and bushes or stones a weapon clears away.
- **How big a map is drawn:** many are laid in a corner of a much larger sheet, so a map is cut to where one can stand and eight squares more.
- **Pins:** the ways out, from the game's own table of doors and the events that open one, by the name of where they lead; ways inside a place are named by
  the floor, and a tap opens the floor one comes out on, here or there. A way out the story moves, opens or shuts (21 maps) is marked only while the save says it is there.
- **Chests:** 12 with a mark of their own, ticked once opened, and what is in them. **Weapon orbs:** 21 chests, marked while they stand ("What can be missed", below).
  **Mana Seeds:** where each rests, ticked once at rest. Three people with a gift.
- **What bars the way:** 14 crystal orbs, the two horned figures, the man by the sewers, and two ways out that want a key or a rope, each with what opens it. Whose magic an orb wants waits for that spirit.
- **Who sells, forges or has a bed, and the cannons:** 22 shops with what they sell and the price, 11 inns, 10 smiths and 7 cannons, each marked while it is there and at work.
- **Who is near:** enemies with their HP and the way they face, people, and the two heroes the player doesn't lead. An enemy and a person are drawn as the game draws them, the two heroes by a plain mark with their drawing on the card, and an enemy has a way to
  beat it. A live mark shows at every spoiler level, so people are called by what one sees ("Knight") until the story has told their name, and a boss is marked only
  once hurt: the game puts him in his room, with his HP, as it loads. From then on he is his own drawing, and a tap says how to beat him. Once he is beaten a mark stays where he stood, ticked.
- **The World from Above** is drawn from the tiles the flight shows, with a sign where one comes down at each place.
- **Our own names:** the game names 31 places on its screen. The others (a cave between two towns, a scene's own map) have a plain name of ours.

## Vitals, Inventory, Missions & Reference

HP of everyone there at the top. Then money, and for each of the three while they are there: level, how much experience the next one takes, HP, MP, the weapon in hand, and
what they wear on head, body and arms. Then what they carry between them, each with the game's own small picture: things with how many there are, the weapons by the
name of the form each is forged to, and pieces to wear, whoever has them on; and the spells each spirit has given, under the spirit's name.

**A tap on any of them** says what it does in numbers, and how one comes by it: the shops, with the price, in every place the story has brought them to and whose name they can read, the last one first; the enemies that
leave it; for a weapon the smiths; and where a spell or a thing there is only one of was given, once it was. "Show on map" opens the last of them. All of it is from the cartridge: 11 things, 60 pieces, 72 weapons, 42 spells,
and the 16 lists the shops sell from. What each spell does is in our own words.

Two numbers open a list of what is left: the seven Mana Seeds, and the 12 chests with a mark of their own.

How many orbs of each kind of weapon were found is counted, from the first on.

**Missions** has the story in 53 steps of ours, in nine chapters: the place, and the one trick worth knowing. Each is ticked by its own mark of the save alone; six
in the middle can be done in any order. We walked all 512 maps with each step's mark held off, but one whose list is another's, the end of the table, and three that only replay scenes or are never come to, and found that nearly every later mark can be had with some step in front of
it still to do: the rope's chest from the first visit, the wood's castle before the queen's. So a mark says nothing of the steps before it. Only the
throne room, which shuts the Empire's castle, ends the six steps that led there. The app takes a chapter to be behind you with its last step, so each chapter ends
with a step that needs all of it the story still asks for. The walk counts too much rather than too little: it lets every spell and whip post be had. Beside it are the seven Mana Seeds one seals, and three favours that end in a gift. Nobody of the story is
named. No player's guide was read: the steps are from the game's own events.

Each step has a small picture: the thing, or somebody it speaks of; and its spot on the Map, which for some is the way out to take. Each seed and each favour says what it gives.

**Ref** has what came before, the story so far, who is who (34, with their drawings), the buttons, the game's screen, how to play, what bars the way and what moves it, and all 42 spells and the charged
blow of each of the eight kinds of weapon. Everything that tells of the story waits for the save. All of it is in our own words, from what the cartridge says.

**Chat** offers questions that fit where they are, and has a hint in three parts for each step.

**Ref** also lists the 84 enemies that are no bosses, from the cartridge: HP, level, strength and defenses, what hurts them twice as much, what they leave and how often, where they are met first, and a tip of ours.
Each is named once one has been where it is met; one that stands there for a part of the story only, from then on, and the one at Tasnica once its king is safe. The list opens on where the player is, and can be kept to a place or a weakness. Two stand on no map: another enemy calls the one or turns into the other.

**The 38 bosses, and the three that only come with one,** are in the same list, with the same numbers, the orb the fight leaves and a tip; "Bosses" keeps the list to them. Each is named from the first blow that lands on him,
and for good once the save says the fight is won, never for standing in his room. The tips are from each one's own numbers, and for six from how the game's program moves him. Each is drawn whole from the cartridge, as he stands when the fight begins.

### What can be missed

From the cartridge: under the marks of nine moments of the story, every way on foot was followed from every spot one can land at.

- **Two places shut for good with something in them.** Potos Village does once the elder has sent the hero away, with 50 GP in the chest in his house. The Empire's castle
  does once one goes into the throne room, with an axe orb and a whip orb (Room 1) and 1000 GP (Cellars 1). That last chest goes sooner: walking into the front hall shuts it, opened or not. The steps before each say so. The other places that shut (the ship in the desert, rooms of scenes and bosses) hold no chest.
- **An orb chest can be lost to another one.** Such a chest stands while fewer than so many orbs of its kind were found, and every orb counts. So an orb had
  from a later place first can shut an earlier chest. Each says until how many it stands. The whip's on the
  iron ship goes first, after one orb of its kind. Five go after two of theirs: both in Moogle Village, the sword's and the spear's in the treasury of Pandora Castle, and the
  javelin's in Matango. The steps that lead to the ship, the village and the treasury say so.
- **The sword's last chest stands in two places** (Tree Palace and Lost Continent), and is one orb: opening either shuts the other.
- **No shop, no spirit and no weapon was found to go away.** What a shop sells is sold somewhere that stays open.
- Not proved: that the tunnels of the Lost Continent can be walked to again once the story is past them. Our search came to them only through a scene.

## Caveats

What ships though no run saw the game itself change it. Each is read where a named source has it ("Builds & Asset Extraction", above) or where the cartridge's own
orders write it. [Limitations](#limitations) has the rest, and "What the runs proved" what was seen.

- **Spells (untested):** the ring showed each where it is listed here, but after an order of the game's that we had it follow out of turn. No run met a spirit.
- **Every weapon but the sword (untested):** six of the other seven were given by such orders too, the Boomerang not even so, and nobody was seen to take another in hand.
- **How far a weapon is forged (untested):** no run paid for it.
- **How good each is with a weapon or a spirit (untested):** the game's two pages of it showed the numbers we had put there. No run saw one go up.
- **Things carried, and anything worn but the first clothes (untested):** the game's ring and our list had the same, and went on agreeing as a candy was eaten and a bandanna put on.
  But an order of the game's that we had it follow out of turn had given them; no run bought or found any.
- **The Girl and the Sprite (untested):** they were brought in by such orders. Only the Girl's MP was then seen to change, by a spell of hers.
- **A level above 1 (untested):** no run gained one.
- **Weapon orbs but the sword’s first (untested):** no run found another.
- **The story after the first village (untested):** each step, Mana Seed and favour is ticked by a mark the cartridge's events set, and no run saw one of those set.
- **Spirits and others who give something (untested):** each is ticked by the mark its own event sets.
- **Chests but the elder’s (untested):** each is ticked by the mark its own event sets.
- **Names of people (untested):** each waits for a mark the cartridge's events set. No run was there as one was told, so all were seen without.
- **A boss but the first (untested):** each is marked once his HP is down, and was seen so in the pit alone. No run fought another.
- **Ways out that come and go with the story (untested):** no run stood by one as it moved.

## Limitations

- **Not tracked:** which weapon orbs were found: the save has a count for each kind and nothing else. A marked orb chest that is gone was opened, or shut by another orb.
- **Not tracked:** the eighth Mana Seed, which nobody can seal, and the last fight: the game saves nothing of it, so the last step stays open.
- **Not tracked:** whether they have been to 18 of the 53 places (eight of them have a shop): no mark of the save is set there and nowhere else. On a new device such a place is
  named once they come to it again.
- **Not shown:** the points toward the next level with a weapon that isn't in hand, and of a spirit's magic: only the level.
- **Not shown:** floors that move a piece of their room, on 28 maps: the chat isn't told of them, nor are they marked.
- **Not shown:** a way one can walk to a pin: the line to it is straight.
- **Not shown:** the other players of a game for three: who leads which hero was read in no run.
- **Not shown:** which bosses can be passed by. We followed the events and found five fights that shut a step and none that is free, but could not settle the rest.
- **Not shown:** what the Lime Slime is weak to: he changes his element as he fights, and the card says so.
- **Not shown:** what the game's program never comes to. A weapon has a kind of enemy it is made against, and a piece a bit for wisdom, and nothing reads either.
- **Not shown:** the Ruby Armet's whereabouts: no shop, chest, enemy or event we found gives it.
- **Not shown:** in Controls, what nobody pressed: a cannon, the page where a name is typed, a second and third player, and the buttons that start the game again.
- **Not shown:** pictures of the heroes' three doubles, which the cartridge has no frames for of their own.
- **Not shown:** the names the player gave, but for the other two heroes' marks on the Map. In the top line and Items the three are Hero, Girl and Sprite.
- **Can be wrong:** of two bosses, snakes, the picture is the head alone, as the program draws the body from parts we didn't put together.
- **Can be wrong:** that they have come to a shop or a smith. For eight places (Neko's, Pandora, Kippo Village, Kakkara, Todo Village, Frosty Forest, Mandala and
  Mountain Road) the save keeps only that the story was near, so one who went by is told of what is sold there. The place's own name still waits until it may be read.
- **Can be wrong:** 81 of the 369 maps change with the story, and are drawn as the story first finds them. A wall that has opened since is still drawn shut, in
  Outline too. The ways out on them do follow the save, one mark of the story at a time.
- **Can be wrong:** what ends a step past the first village is read from the cartridge's events and was seen in no run, and so are the seeds and the favours.
- **Can be wrong:** the world is drawn with the sunken land in its purple mist, as it is for most of the game. The land that rises late isn't drawn, though its
  sign is there once visited.
- **Can be wrong:** a sign on the world is where the game's table puts a landing; no landing was seen.
- **Can be wrong:** a few doors come out on ground the Outline has as solid, some thirty of a thousand: there the story lays a piece later.
- **Can be wrong:** an enemy's card names the first place it is met in by our order of the story. Where the order is free, that can be a place they haven't been to.
- **Can be wrong:** a piece that adds to an ability adds 5 by the cartridge's numbers. The program goes astray with some together, and can take 2 away instead.
- **Can be wrong:** what a shop sells can be read on its mark from where the story first leads there in our order of it.
- **Can be wrong:** what an enemy leaves is the cartridge's chance for a chest, times that for the thing in it. No run counted any.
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
- On the gaming PC, one run (2026-12-31): `pc`, below. `verify/secret-of-mana-first.steps` is to go from a new game to the first enemies, but he missed a narrow gap on the
  way to the sword: a press came out a frame shorter there than when it was tried. That step is wider now, and went well four times of four on the laptop with every press up to a frame off. So no sword, step or enemy was seen on the PC. Mabel itself wasn't open beside the game; its
  reader was.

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

A mark doesn't only count up to where a step ends. 52, which says how far one is as a guest in the castle, stands at 14 from the first look at Northtown (event 1608)
until the invitation sets it to 0 (event 1297), and doesn't come back to 14. 36 stands at 15 from the rescue until the king is home, and 144 and 147 at 14 or 15
while their seeds are stolen. So the tests give each step the values its marks pass through, not only those that end a step.

### Where the words are from

What the manual says the sums do is from the program itself, by our own reading of it; nobody has measured it in play.

| What is said | Where the cartridge has it |
|---|---|
| A blow before the gauge is full misses more often, and is weak more often | `C0:505B`: what decides whether it hits is halved while the weapon recharges, and `C0:51E7` decides by the same number whether it has its full strength |
| Whoever strikes the last blow learns about twice as much | `C0:4358`: 9 less their skill, half of that against a lower level, and the other two get half, rounded down |
| A weapon's level goes up at 99 points, a spirit's magic at 100, and either stands at 99 from level 8 on | `C0:43AC` and `C0:4358`, `D0:4DCD` |
| Mana Magic works only on a sword, in the Hero's hand | `C8:ECEA` and `C8:ED68`, its two halves: neither does anything unless he holds a weapon of kind 1 |
| Silence confuses an enemy | Its line in the game says so, and its record gives the ailment that the game calls confused |
| Change Form turns an enemy into another, weaker one | Its line says to a weaker level; its record's ailment picks one of eight shapes by lot (`C8:E52F`) |
| Each seed, held up to, lets all magic grow a level further | `D0:4DCD` holds it at the mark 252, which event 1428 puts up by one: the sword's first time at the water seed (516) and the sealing of each of the others lead there |
| Which spirit gives whom what | The orders of the events that the spirits set off (558, 1409, 908, 594, 1412, 1205, 1414, 1415) |
| What a blow does to what is in the way | `C1:D293`, by the last two bytes of each field: the sword or the axe cuts bushes, the axe breaks boulders. A post asks for the whip in hand (event 1784), the horned figures for the axe (492) |
| What a crystal orb answers to | Events 848 to 855, one for each spirit: the numbers of its spells for the Sprite, and for light the one that strikes. The Analyzer is asked after by itself |
| Mara's husband did her work before her | Event 921, where she says so. The guard of the way to Northtown (event 931) sends away whoever hasn't heard her |

### What the runs proved

But for the last, Snes9x's core on a laptop, with no window and no sound, 2026-12-31, on the cartridge named above: the same core as RetroArch's, driven by a script.
This reader was run over the console's memory, kept every fifteenth of a second in the longer runs, and over single moments beside their pictures.

- `new`: a new game, untouched, to the sword at the stream. Between them the game shows scenes and a flight of its own, told as no place.
- `fight`: on from there, by our Outline: bushes cut, out by the way marked, and a fight with the first enemies.
- `home`: on from there: home to the village, down into the pit, its fight won, the chest in the elder's house, and out of the village for good.
- `three`: the other two brought in and their spells given, by the game's own orders, which we had it follow out of turn. No value counts
  for having been put there; what it did next does.
- `flight`: a flight asked for by us, then flown.
- `maps`: the maps loaded one after another by the game's own doors, for the pictures ("Verification", above), with what the console had in memory at each: 309 moments in which the hero stands on a map.
- `near`: a map loaded as in `maps`, with the hero set down beside one enemy of a kind no other run had met (2027-01-01).
- `boss`: the fight in the pit again, as in `home`, kept each time he was hurt (2027-01-01).
- `names`: the other two brought in by the game's own orders, twice, and named on its own screen each time (2027-01-01).
- `bag`: on from `three`: things and pieces given by the game's orders, a candy eaten and a bandanna put on through its own ring; then two shops opened the same way,
  for what they sell and the price (2027-01-01).
- `keys`: every button pressed one by one: on foot, in a fight, in the rings, in a shop and in a flight, each with a picture before and after (2027-01-01).
- `skill`: on from `three`: numbers of ours put where the program counts skill (`C0:4422`, `D0:4E29`) and the points toward the next level (`C0:43F7`, `D0:4E01`), and the game's own pages of weapons and of magic opened (2027-01-01).
- `pc`: on the gaming PC, in RetroArch, silent and without a screen: a new game, the opening, and the stream. The reader ran beside it for 2,727 looks, a
  thousandth of a second at most each. Four of them told nothing. The pictures show where
  he stands and which way he faces; HP, level and money were on none of them, so they prove nothing of those.

The presses and the pictures stay on the laptop they were made on, for they show the game. Each run began where the one named left off:

| Run | Began from | Recipes | Snapshot folders |
|---|---|---|---|
| `new` | the console switched on, no save | `new.steps`, `sword.py` | `new1`, `sword2`, `snap-new`, `snap-new2` |
| `fight` | `new` | `fight.py`, `ring2.py` | `fight4`, `ring2`, `snap-fight` |
| `home` | `fight` | `onward.py`, `onward2.py`, `pit.py`, `chest.py`, `chest3.py`, `elder.py`, `out.py` | `onward1`, `onward2`, `pit1`, `chest2`, `chest3`, `elder1`, `out1` |
| `three` | `fight`; two heroes, six weapons and the spells put in by the game's orders | `party2.py`, `spells.py`, `spells2.py`, `bits.py` | `party4`, `spells1`, `spells2`, `bits1` |
| `flight` | `three`; the flight itself asked for by us | `fly.py`, `fly3.py` | `fly1`, `snap-fly`, `snap-fly2`, `fly-ram` |
| `maps` | `new`; each map asked for by us, through a door of the game's own | `sweep.py` | `sweep4` |
| `near` | `new` and `three`; each map, the spot and the marks of the story asked for by us | `near22.py` | `near1`, `near2` |
| `boss` | `home`, before the pit | `pit2.py` | `pit2` |
| `names` | `fight` | `names.py` | `names1`, `names2` |
| `bag` | `three`; `home` for the shops; the things, and the shops' lists, by the game's orders | `bag.py`, `bag2.py`, `bag3.py`, `bag6.py`, `shop.py` | `bag1`, `bag3`, `bag4`, `bag7`, `shop1` |
| `keys` | `fight`, `home`, `three` and `bag`; for the charged blow the skill with the sword put in by us, and the flight asked for by us | `keys.py`, `keys2.py` to `keys8.py` | `keys1` to `keys8` |
| `skill` | `three`; the numbers put in by us | `skill.py`, `skill5.py` | `skill1`, `skill5a` |
| `pc` | the console switched on, no save | `verify/secret-of-mana-first.steps` | `pc1` |

`status.py` (`status1`) opened the status page after `new`, `fight` and `home`, for the money.

| Group | Run | What agreed |
|---|---|---|
| `place` | all | The title, the list of names and the opening's scenes told as no play; the fallen log, the stream, the way home; the world in a flight |
| `position` | `new`, `fight`, `flight`, `pc` | He stands where the picture has him, facing his way; the way out was where its mark is; in the flight three spots, over the river, at sea and by the desert's coast, are where our world has them, and the game's compass agreed on the heading at each |
| `party` | `new`, `fight`, `three` | HP 50, then 46 and 42 after two hits, as the meter and the status page said; level 1. With three, HP 50, 45 and 40, and MP 8 and 8. The Girl's Stone Saber took hers from 8 to 4, and the ring said so. The status page had 16, 15 and 5 to go for the next level, as read |
| `around` | `fight`, `home`, `three`, `maps`, `near`, `names`, `boss` | 75 of the 84 kinds of enemy were told of, each with its HP. On the 27 pictures of `maps` that show two kinds or more, each mark is at the feet of the one it names: enemies, villagers, soldiers, the king. In `fight` a Rabite had 20 of 20, and was told of no more once beaten; in `three` one that had been struck had 2 of 20, and the Girl and the Sprite stood by him. In `home` the boss of the pit was in memory with 150 of 150 before his fight, and nobody was told of; in `boss` he was from the first blow that landed, at 132, and his mark went with him down to 2. In `names` the Girl was typed in as DAFNE, then as ZOE, and the Sprite as LUX, then as KIP; each name was read as the screen had it |
| `money` | `new`, `fight`, `home` | 0, then 2 GP once an enemy was beaten, then 152 after the pit and the chest, as the status page had it each time |
| `weapons` | `new`, `three`, `skill` | The page of weapons had 1 to 7 beside the seven, Glove to Boomerang, as we had put 12 34 56 7 there, a figure for each half of a byte. No sword told of before it was pulled out, though the pack has it; then the sword. Six more, given by the game's orders, by their kinds on the ring |
| `carried` | `bag`, `new` | The ring said Candy X3, and X2 once one was eaten, with HP 42 then 50; Magic Rope, Medical Herb, Bandanna and Elbow Pad were there as listed. The Bandanna went from "0 to 2" to "2 to 2" once on, and was read as worn. The first shop's five goods and five of another's were asked for at the prices listed |
| `story` | `new`, `fight`, `home` | The first four steps, each next in its turn: the sword (mark 16 at 1), a bush cut (2), the first enemy (3), the pit (6), its fight won (7 to 10), sent away (11). The orb the boss left made the sword's count 1. The chest gave 50 GP and set its mark |
| `spells` | `three`, `skill` | The page of magic had 1 for Gnome and 3 for Salamando, of 12 34 put there. Each spirit's spells on the ring, in the order and for whom they are listed here |

**Built, not seen in play:** every step after the first four, a seed sealed, an orb chest, a way out that moved, a favour, a level gained, a weapon forged, a landing, a flight out of a cannon, one of the three down or gone, a thing bought, and everything after the
first village.
