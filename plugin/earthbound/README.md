# EarthBound

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [EarthBound](README.md) | `SNES-EARTH-BOUND.4048.v0` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading+room), enemies (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (9), chips, hints, wayfind UI |

**4 stars: 80%**

Map 20 of 29, Items 5 of 9, Missions 4 of 7, Manual 13 of 14, Chat 3 of 3

Not in this game: 3D tilt (The game is flat, or each place is one painting); Height shading (The ground of the game has no height); Rivals and other players (The game has no races and no rivals); Timeline or best results (The game has no timetable)

<!-- mabel:game-support:end -->

**Seen beside the game in nine short runs, never played through.** Everything Mabel reads here was read as the game's screen showed it, from
two saves players shared and a new game ("What the runs proved", below). One step of the story was seen to tick, the mayor's key; the others weren't.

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
| pk-hack/CoilSnake | GPL-3.0 | Facts only: how the world is laid out, a second time; where the title's picture and the list of photographs are, held by what comes out and by the scripts that take them |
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
  machines, the desks of hotels and hospitals, the eight Sanctuaries, and where Next is done, called by who or what is there. A present,
  a telephone and a cash machine are drawn as they stand in the game. A shut door says what opens it, as far as the scripts tell, or that the whole town is shut. The Hint Shops are marked. So is every place to rest: whoever or whatever gives all of them their HP and PP back for nothing, only while the game's script does, and whoever does it for money outside a hotel or hospital. The 32 spots
  where his picture is taken are marked too. Ordinary houses are a kind of their own, off at first.
- **People:** somebody he has met, by name, where they are at that point of the story, by the game's own marks for who is there. Who has something
  for him has a mark of its own, without saying who, until it is given.
- **Enemies:** those on the screen with him, where the game has them, each drawn as in a fight; in a fight, those who are in it, with the HP each has left. The game
  makes wild enemies just out of sight, and those aren't told. Who stands and fights has a mark once one has been met, and bosses as he comes
  before them. An enemy's number is written at two places in the whole cartridge, as a figure is made and as a wild enemy is put in
  it, so nothing stands there under another's. In a fight some thirty go over to a second number and back, for more tricks than four: both are
  one enemy here.
- **Our own names:** houses the game has no name for are called by what they are, and a room by where it lies in its place. Where nothing
  tells rooms apart (the Monkey Caves, the Pyramid, Stonehenge Base, the Monotoli Building) they have a number of ours.

## Vitals, Inventory, Missions & Reference

HP of whoever is led, at the top. Then money on hand and each of the four while they walk with him: level, HP, PP, what they wear and what they
carry, by the game's names; then the bank and what is with Escargo Express. Each thing opens what it does, where it is had as far as he has been,
and the Map on a present with it, on who gives it or on who sells it.

**HP in a fight.** The meter rolls. The game keeps two numbers for each person: the one the meter shows, and the one it rolls to. The
one shown is the one read here, so Mabel's number rolls with the screen's: 260 down to 227 in two seconds, after a bite in a run.

Missions is the story in 8 chapters of short steps, each with a picture of its spot cut from the sheet, with the eight melodies under Side Quests too, since some can be heard early, and the Inventory's counts of presents and photographs open lists by town. Ref is a manual in our own words: how
things stood, the story as far as he is, the buttons on a picture of the pad, how to play, each move and PSI with its buttons and levels, what stands in the way and what gets him past it, a fight's screen with its parts
numbered, what each thing does, where it is had and which enemies leave it, who is who with the game's own figures, and every enemy, with where it lives when that is one place.

## Limitations

- **Not shown:** two things alike in one person's bag show as one.
- **Not shown:** ills, the names the player gave, and how much experience is missing for the next level: the game's table of it stays in the cartridge.
- **Not shown:** pictures of things. The game lists them by name, and a thing's record holds no picture. Four are drawn somewhere as a figure, and those have it: the
  Teddy bear, the Jar of Fly Honey, the Hawk eye and the Bicycle.
- **Not shown:** of who gives a thing, somebody who phones or comes by themselves has no mark: they stand nowhere.
- **Not shown:** floors that lie over each other. A house or a tower has each of them on its own, as the sheet has; no picture shows the one below.
- **Not shown:** an enemy that lives in more than one place has no line on where, for it would name places he hasn't been to.
- **Not shown:** where the bus stops.
- **Not shown:** of 11 shut doors, what opens them: they say that it is the story.
- **Not shown:** at the very end the game doesn't save, so the last step never ticks.
- **Can be wrong:** 28 of the 2,560 squares the sheet is divided into hold pieces of more than one room of the same place. There the
  Map can show the room beside the one he is in.
- **Can be wrong:** a floor is found by where he stands, and for most of a second after a door the last place stays.
- **Can be wrong:** a picture is of one moment of the story: Onett by day, Threed with its dark sky even once that has gone. Bridges and
  blocks that change with the story are drawn one way.
- **Can be wrong:** the order of the steps comes from the cartridge's scripts. In both saves the steps done fitted where they stood, and a new
  game had none, but no step was seen to tick in play. Where the game leaves
  the order open, the steps have one. A melody passed by is next until its chapter is over, then only a side quest.
- **Can be wrong:** a shop's card can stay back when a thing there has another's name inside its own ("Thick fry pan") and no place that sells or
  holds the other has been visited. In the usual order of the towns that doesn't happen.
- **Can be wrong:** a present in a place the story has shut for good stays a present not opened.
- **Not supported:** the Japanese cartridge, translations and randomizers; other cores than Snes9x, and Windows.

## Verification

- On the gaming PC, five runs (2026-12-31) and four (2027-01-01): "What the runs proved".
- Unit tests on a made-up cartridge and a made-up running game.
- Built from the real cartridge in the core's own sandbox (2026-12-31): 149 places, none failed, in 69 seconds on a 12-core laptop; 8 MB. Again with the enemies' and people's pictures (2027-01-01): 151 pieces, none failed.
- In the app at a phone's and an iPad's size (2026-12-31, and at a phone's 2027-01-01), fed what was read in the runs, and put beside the game's own pictures of those moments.
  Mabel itself wasn't open beside the running game.

What is known, and how:

| What | Where it's from | How sure |
|---|---|---|
| Maps, colours, blocks, packing | The cartridge: every place builds; the pictures looked at are whole | Good |
| Doors, people, presents, shops, prices, Sanctuaries | The cartridge: every door that leads to another place leads to one that is drawn | Good |
| Names of things, and where each is worn | The cartridge, held by a test | Good |
| The story's marks and their order | The cartridge's scripts: which person or spot sets each. Two saves and a new game fit it | Fair |
| What an enemy is weak to, in the steps | The cartridge's list of enemies | Good |
| The Sword of kings, found nowhere else and only for a while | The cartridge: no present, shop or person has it, only one kind of enemy, 1 time in 128. The four groups it comes in are all in Stonehenge Base, and stop with mark 126, which the script after that base's last fight sets and none clears | Good |
| Magicant, once and no more | The cartridge: no door leads in, and the one script that takes him there runs as the last of the eight melodies is heard, and not once mark 74, of the fight at its end, is set | Good |
| The last chance to shop | The cartridge: from the last machine's cave a door leads out to where Teleport works. The cave beyond the last yes has no way out, and no Teleport | Good |
| What the running game says | Three sources that agree, and "What the runs proved" | Good |

### What the runs proved

Five runs on the gaming PC, 2026-12-31, 03:26 to 03:41: RetroArch's Snes9x, silent and without a screen, on the cartridge named above. The core
found the game by its id, and this reader ran beside it, two looks a second. The presses are in `verify/earthbound-<run>.steps`, written
and tried in the emulator's core before, and followed blind. The saves are players' own, from zophar.net, and aren't in this repo:

- `first`: number 22403, sha1 `9993435118dab34242fdc55f6322b021e9b4fa43`: three people in the desert's drugstore.
- `second`: number 22985, sha1 `d45fbc377d3636f0e6a1993d67a8a5893abc7e9e`: four people in the last cave.
- `third`, run twice: the first save, with where he stands put, by us, beside a present in the Gold Mine. No value counts for having been put there.
- `new`: no save: a new game, from its first scene to the hall downstairs.
- `walk` and `shop`: two rehearsals of `third` and `first`, in the emulator's core alone on a laptop, 2026-12-31, its memory kept twice a second. `recorded.test.ts`
  reads them. They prove what the game's memory holds of enemies; Mabel has not been open beside a game with one in sight.
- A tour of the whole game, in the emulator's core alone on a laptop, 2027-01-01, its memory kept three times for each stop: through the game's
  own doors into 144 of its 149 places, and into 109 fights that hold 132 of its 138 ordinary enemies. The core put the door, or the fight, on
  the game's own list of things to do; the game did the rest. `counted.test.ts` reads it: each place by name with where he stands, and each
  enemy with its health. No door leads to the other five (Sea of Eden, A Memory 3 and three places of scenes), and six enemies weren't met.

Four more, 2027-01-01, 04:57 to 05:06, the same way, with no sound stream at any time: `first` and `third` again with this version, and two on the first
save changed by us. No value counts for having been put there:

- `home`: where he stands, put in his house.
- `giver`: where he stands, put before the mayor, and the story's marks, put back to the morning he asks for the key.

| Group | Run | What agreed |
|---|---|---|
| `place` | all | A shop, the desert, a mine, the last cave, and at home his room, upstairs and downstairs; the title, the list of saves and naming told as no play; a fight kept its place |
| `position` | `first`, `third`, `new` | Walks in the shop and out of it, in the mine and through the house, the arrow where he stands on the built map, facing his way |
| `party` | all | Who, level, HP and PP with the most of each, for three, four and one, as the Status pages have them. In a fight PP went from 80 to 70 and HP from 260 to 227, rolling as the meter did. Experience: what the game's own table asks for the next level, less it, is the Status pages' number for all four of `second` |
| `money` | `first`, `third`, `new` | $782 on hand and $17777 in the bank, as the cash machine said; $100 taken out; $18 paid at a door. After a won fight the bank read $304 more, which no screen showed |
| `things` | all | Every bag and all that is worn, for all of them; a Bicycle and a Croissant more in the bag |
| `stored` | `first` | The 13 things of Escargo Express's own list; the Bicycle gone from it once ordered |
| `figures` | `walk`, `shop` | Everybody the game drew near them, each an enemy of the cartridge's own list: the ant of the mine as it walked up to them, a mole, a butterfly. One that had gone was told no more |
| `fighters` | `walk` | The ant of the fight, from 308 of 308 HP down to 2, blow by blow as the game said them, and gone at its end |
| How many things, level, experience | `first` again | 10, 11 and 11 things; levels 30, 28 and 28; 111097, 91493 and 91921, as the Goods and Status pages have them |
| The fight | `third` again | On the PC this time: the ant at 308, 267, 193, 109, 43 and 1, less by the 41, 74, 66 and 42 the game's words gave as they were seen, and gone at its end |
| A present | `third` again | 59 opened, then 60, and the Croissant that was in it in his bag |
| People | `home` | His mother at the table and the dog to her left, where the Map has them |
| A step | `giver` | The mayor gives the Key to the shack: his mark is made, the key is in the bag, and Next goes from "Ask the mayor for a key" to "Open the shack with the key" |
| `story` | `third`, `new` | A present opened set its own mark, twice. The marks of a new game's opening, which end no step |

**Built, not seen in play:** every other step of Missions and any Sanctuary ticking, a friend joining or leaving, a thing changed for another to wear, a sale, the
bus, and the sea.
