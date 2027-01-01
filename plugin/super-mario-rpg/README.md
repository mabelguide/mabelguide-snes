# Super Mario RPG

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [Super Mario RPG](README.md) | `SNES-SUPER-MARIO-RPG.3BB4.v0` (unit) | 2D surfaces · per-room | pan/zoom, 2D rotate | player (heading+room), enemies (tokens), NPCs (tokens) | exits, items, objectives, POIs, auto-hide, wayfind, notes | items (full)+gear+game icons; missions (main+side+collectibles) | ref (7), chips, hints, wayfind UI |

**4 stars: 80%**

Map 21 of 30, Items 7 of 9, Missions 4 of 7, Manual 13 of 14, Chat 3 of 3

Not in this game: 3D tilt (Each room is one painting); Other floors shown faintly (No room lies over another); Timeline or best results (The game keeps no timetable)

<!-- mabel:game-support:end -->

The Map of its thirty-four places, what enemies, things and moves do, and the story in our own words. The maps and the lists are built from the
player's cartridge. Where he is, what he has and how far the story is are read from the running game.

**Seen beside the game for its first hour only, never played through.** Three runs on the gaming PC and replays of our own play on a laptop go from Mario's
Pad to Bandit's Way ("What the runs proved", below). All that comes after is from the cartridge's own scripts and unseen in play ([Caveats](#caveats)).

## Builds & Asset Extraction

- US cartridge, the only version looked at: sha1 `a4f7539054c359fe3f360b0e6b72e394439fe9df`, from `mabel drive sha1` on the file, 2026-12-31;
  4 MB, matched by its title, checksum and version byte.

This repo holds names, addresses and formats only: no pictures, maps or text of the game's.

| Source | Licence | What was taken |
|---|---|---|
| The player's own cartridge | | Every list and address below was tried on it |
| verdite-project/super-mario-rpg-disasm | MIT | How blocks are packed, how a room is drawn, its lists, and what the scripts' orders are, written in TypeScript from its documents (`THIRD_PARTY_NOTICES.md`); where the running game keeps things |
| Stef Kischak's smrpgpatchbuilder | MIT | Facts only: names of marks and rooms. They are for a changed game, and several are wrong for this one, so none was used without the cartridge's script |
| Dorkmaster Flek's smrpg_web_randomizer, Seto10987's SMRPG-AP-Tracker | MIT | Facts only: which chests there are |
| LazyShell | AGPL-3.0 | Facts only |
| Data Crystal's page of the game | Not looked into, so treated as closed | Facts only: where the running game keeps things, a second time |

No player's guide was read.

### The cartridge's own processor

The cartridge has a second processor of its own, the SA-1. The room he is in, where he stands and every mark of the story are kept in
that chip's 2 KB (`00:3000` to `00:37FF`) and the cartridge's 32 KB (`40:0000` to `40:7FFF`), not in the console's own memory. A Mabel that
reads both is needed, which sdk 0.61.0 stands for, so that is the plugin's `minSdk`.

## Map

- **Thirty-four places, 375 floors: the whole game.** Bowser's Keep as it is at the start, Mario's Pad, Mushroom Way, Mushroom Kingdom,
  Bandit's Way, Kero Sewers, Midas River's landing, Tadpole Pond, Rose Way, Rose Town, Forest Maze, Pipe Vault, Yo'ster Isle, Moleville,
  Moleville Mines, Booster Pass, Booster Tower, Marrymore, Star Hill, Seaside Town, the Sea, the Sunken Ship, Land's End, Vista Hill, Belome
  Temple, Monstro Town, Bean Valley, the Casino, Nimbus Land, Nimbus Castle, Barrel Volcano, Bowser's Keep farther in, Weapon World and the
  Factory.
- **Rooms left out:** what is ridden or run down (68 to 73, 14, 54, 238), the dreams of an inn (502 to 504), the room behind Monstro Town's
  sealed door, which is black (351), where the last fight and the ending play (88, 496), other scenes of the story (63, 382, 429, 436), and
  those of the opening, the ending and the makers that nobody walks in.
- **One floor, several numbers.** The story gives a room a new number when it changes what is in it. Rooms whose pictures are the same to
  the pixel are one floor; the town under attack differs only in its picture's details, and is drawn as it is in peace.
- **Render** is the game's own drawing. **Outline** is where one can get to from the room's ways in, with the walls that stop one.
- **Pins:** ways out, treasure chests, hidden chests (off at first) and save blocks. A chest is hidden when its script counts it for the
  man in Monstro Town who says how many are left. He counts to 39, and 34 are marked: some of those are no chests to the game but have a mark
  of the story for their own. The scripts don't tell which the other five are: no other event that can be reached was found to count one.
- **Shops and inns** are marked where whoever keeps them stands: 26 keepers and sellers, and six places to sleep. A shop's card says what it sells. One
  is marked only while it is open. That goes by the marks by which the scripts choose the state of the room he comes into, or hide whoever keeps it there: in Seaside
  Town those who came back from the shed, in Moleville three who trade once the mine cart has run. The two of
  Tadpole Pond only come once he talks to a tadpole, and are marked where the cartridge has them wait.
- **Heights:** the cartridge gives a spot's height in steps of 16 pixels, as it does the ground's. Where a way sets him down agrees with the
  ground there nearly everywhere, and each chest hangs three steps or more over the shadow drawn for it. A picture goes up as far as
  its highest chest.
- **Enemies** stand where the game has them, each drawn as itself, with its name. Seven have no drawing on the cartridge and keep the plain mark. In a fight the Map has whom he fights, in a row
  before him, with HP. A boss waiting in his room is not named, so as not to give him away.
- **Big fights:** 36 marks for the 37 fights, for the last two on the Keep's roof are one scene. A "?" stands where one waits once the story is that far, or
  Next's own mark does where the step ends there; the name, the picture and how to win come as the fight begins. Nine begin as he comes in
  or by a scene, so their mark is in the middle of the room.
- **People** he can talk to are marked too, each drawn as themselves, by name where the game names them and else by what they are: Toad, Mole, Villager. They are there only while the game draws them.
- **Names** of the rooms are ours, by what is there or where it lies.

By design:

- A door's mark is on the square he goes through, inside the doorway. The wall drawn before it can make it look up to a
  door's width beside the door.
- A chest with several coins is ticked at the first. The rest are gone once he leaves the room.
- The Crossroads in the Forest Maze doesn't say which way is right. Each way counts those taken before it.
- A menu, the map of the world, the mine cart and the like have nothing of the field in memory: his spot stays what it was.
- Bowser's Keep from outside, Booster Tower's balcony, the volcano from outside and the beanstalks are drawn whole, with the
  sky, for their pieces hang apart.

## Vitals, Inventory, Missions & Reference

Items has Mario's HP at the top, coins, Frog Coins and FP, then level, HP and what they wear of each who walks with him, and the bag. A
card there opens what each thing does, and one the special moves learned.

- **The story:** 53 steps in nine chapters, and 26 side quests. Their order and what ends each come from the cartridge's scripts: a mark set by the
  scene that ends it. The words are ours.
- **Why no step ends early:** a later step's mark puts all before it behind him, so each was asked "can this be set too soon?" The map of the world opens
  every place by a mark of the step before, and inside a place the scripts ask for one: the cliff for the landlady's help, the shed before the
  elder is home, the guard at the hot springs for the queen's fall, the bus for the king's word. Two did come too soon: the Chancellor marks the
  pond as well as the sewers, so the river ends by the paths its landing opens; and the mine cart's own mark is set as he gets in, so that step
  ends by the path to Booster Pass, which the scene after the ride opens once all are home.
- **Where to find a thing:** each of the 157 says how one comes by it in a line that names no place. For 128 of them rows name the shops, chests,
  sellers and side quests once he has been there. "Show on map" opens one of them: what is there once before a shop, and the shop the story led him to last before the
  others. Items draws only what he holds, so this tells where *another* is to be had. What there is only one of, 25 things, can't be looked up
  before he has it: its chest or quest is told by the Map and Missions alone. The lists of the shops, the things in the chests and what enemies leave are the
  cartridge's, and a test holds each to it. A row goes by the step that leads there and by the same marks as the shop on the Map.
- **Hidden chests:** a list of 34 by room, each told once he is through its place. It opens from the game's own count, under Journey in Items.
- **The next level:** what Mario still needs is from the cartridge's table and the experience he was given in all. The game's own status page said 29 and 19 to go,
  as this does, in the emulator's core alone on a laptop (2027-01-01).
- **Missed for good:** five side quests. The scripts take away the way to them, or whoever gives the reward, once the story goes on. Nothing else was
  found that closes. A thing that wasn't found is not proof that there is none.
- **Enemies:** HP, strengths, weaknesses, what they leave and what a Yoshi Cookie gives are the cartridge's. Where each is met comes from the
  fights of each room and script, and a test asks the cartridge for every one. Left out: the five of the lessons on Mario's Pad and in Monstro
  Town, one with no name, and those no room or script sends, Drill Bit among them.
- **Places:** the list can be kept to one place, and opens on the one he is in.
- **Advice** for each of the story's own fights is written by hand. For the others it is made from the cartridge's numbers: 195 of 201 have some.
- **Pictures:** 194 of the 201 have the game's own drawing. Seven have none there: the Formless, the Mokura, the four crystals and
  the boss of Seaside Town.
- **Things and moves:** the numbers and the game's own line for each. When a move is learned is the cartridge's.
- **Where he has been** is known from the save too, so what names a place is told on a device that never saw him there. Each counts by a mark that is set in it,
  or in the one place it alone leads to. Pipe Vault, which he can walk past, and Yo'ster Isle count once he
  has gone down the pipe from one to the other, and so do the vault's enemies and the hidden chests of both. Vista Hill and the Casino count only once he is seen there.
- **The story, and who is who,** are in our own words. What tells of the story waits until the save is past it, and a person until he has met them; the
  fifteen have the cartridge's drawings.
- **The buttons** of walking, the menu and a fight were each pressed in the emulator's core alone on a laptop (2027-01-01). L, R, Select and Start do nothing by
  themselves. The mine cart's are from the cartridge's own code, and nobody pressed them.
- **The picture of a fight** under On screen is put together from the cartridge's drawings, laid out as the first fights are. The ground and the numbers
  in it are ours.
- **Chat** is told the party, the FP, the coins and, in a fight, who is there and how one of the story's is won. Each of the 53 steps has a written hint in three parts.
  The AI gets a hint that names a place only once he has been there: at 16 steps the second or third part names one he is still on his way to, and the app then keeps the whole
  hint back unless only its first part was asked for.
- **Known from the game, not from the cartridge,** and to be seen in play: that turning the control pad helps Sleepy Time, Mute, Terrorize, Poison Gas and
  Snowy; that the bonus that jumps up and down at a new level is worth more; and several of the tips against a boss.

By design:

- In the menu HP and what each wears stay what they were until the menu closes, as the game keeps them. What is put on there leaves the bag
  at once, so for that moment it is in neither.
- Three things have a word of ours before their own name, for the game calls two of them the same: Lucky Hammer, Full Beetle
  Box and Odd Mushroom.
- Two enemies of one name are told apart by their HP or a number.

## Caveats

What ships though no run saw the game itself change it. Each is read where a named source has it ("Where the running game keeps things", below) or where the
cartridge's own scripts write it. [Limitations](#limitations) has the rest, and "What the runs proved" what was seen.

- **The story once Mallow has joined (untested):** each step from the thief on ends by a mark the cartridge's scripts set, and no run saw one of those set.
- **Side quests (untested):** each is ticked, or closed for good, by such a mark too.
- **Chests (untested):** each is ticked by the bit its own number gives. One went out as Mario struck a chest on Mushroom Way and his coins went from 0 to 1, by
  the reader. No picture shows it: that chest holds several coins and looks the same until the last.
- **Hidden chests (untested):** how many were found is the number the man in Monstro Town reads, and no run found one.
- **Frog Coins (untested):** the menu said 0, as Mabel did. No run got one.
- **Toadstool, Bowser and Geno (untested):** each is read as Mario and Mallow are, by the next numbers. No run met them.
- **A level above 2 (untested):** no run gained a third.
- **Shops past Bandit’s Way, and when each opens (untested):** the lists are the cartridge's, and nobody saw one of those shops with Mabel beside it.
- **Things kept for later (untested):** their list is read as the other two of the bag are. Nothing was in it in a run.
- **The story so far, who is who and Chat’s hints past Bandit’s Way (untested):** each waits for a mark of the story, as the steps do.
- **Three of the eight ways he can face (untested):** the other five are in pictures.
- **Enemies and people past Bandit’s Way (untested):** they are read and named as those of the first hour are, and each name is held to the cartridge. Nobody
  has seen them beside the screen: the volcano's flames, the small ones and the copies in Weapon World are told by their pictures in the cartridge alone.
- **Places past Bandit’s Way (untested):** the room's number is what it is everywhere, and the maps are the cartridge's, but nobody was seen to walk there.

## Limitations

- **Not tracked:** the chest that bites in Bean Valley. The game sets the same mark after any chest that bites, so it is no side quest, and whoever
  sits in it is marked on the Map and named in Ref only while he is fought.
- **Not tracked:** when the bird in Nimbus Castle is beaten. His scene sets no mark of its own, so after the fight his mark on the Map is a "?"
  again until the queen is beaten too.
- **Not tracked:** when the boss at the forge, the chest that bites in Bean Valley, and the second of the Factory's two bosses in a row are beaten. The last is ticked with the
  boss after him, the other two never.
- **Not tracked:** 16 of the 163 chests marked. Each is there again in a later state of its room, with a mark of its own in the game for each.
- **Not shown:** the river itself in Midas River, and Booster Hill: they are ridden and run down. The ways there say "Down Midas River" and
  "To Booster Hill" and open nothing.
- **Not shown:** the way back up out of the Forest Maze's burrows, where a script and not a spot takes him out.
- **Not shown:** who starts a fight only after a scene, as the whirlpools' Shogun does, until the fight.
- **Not shown:** the way from one room to the next by a tap. A mark of a way opens only another place.
- **Not shown:** how many of a thing are in the bag.
- **Not shown:** what is in 11 chests whose own script decides it, among them those that bite and the prizes behind the six doors.
- **Not shown:** where to find a thing he doesn't hold. 25 things there is only one of are in no list of Items until he has them.
- **Not shown:** where to find 29 things on the Map. They are the prizes of games, what the story hands over, and a few nothing was found to give.
- **Not shown:** what the other members need for their next level.
- **Not shown:** the buttons of the river, of Booster Hill and of the Yoshis' race, nor what is on the screen there and in the mine cart.
- **Not shown:** five of the 39 hidden chests. The scripts don't tell which.
- **Can be wrong:** outside the Casino and in Nimbus Castle's Left Hall one looks like another than comes, and is called what it looks like.
- **Can be wrong:** the mother and her son in Mushroom Kingdom. Free him first and she still gives her present, but the game keeps no mark of it, so
  the side quest stays open.
- **Can be wrong:** on the Map the two chests that bite in Kero Sewers and the Sunken Ship are ticked when struck again after the fight.
- **Can be wrong:** the desert's sinkholes are marked where they are as a room is entered. Whether they move hasn't been looked at.
- **Can be wrong:** in Booster Tower the Railway's picture has a sliver of another room at its right.
- **Can be wrong:** where one can get to is followed over the ground's squares, not over how high he jumps, so the Outline can have a ledge
  he never stands on.
- **Can be wrong:** a room is drawn as it is entered. A sewer whose water the story lets out is drawn one way.

## Verification

- Beside the game's own screen on the gaming PC, three short runs, and on a laptop (2026-12-31): "What the runs proved".
- Unit tests on a made-up cartridge and a made-up running game, and tests on the real cartridge that run where one is there.
- Built from the real cartridge in Mabel's own sandbox (2026-12-31): all 34 places and both lists, none failed, in nine minutes on a busy
  12-core laptop; the slowest place alone took under two; 11 MB.
- In the app at a phone's and an iPad's size (2026-12-31), fed made-up moments of the story. Mabel itself wasn't open beside the running game.
- All 38 parts built again from the real cartridge, none failed, and the marks and cards in the app at both sizes, fed four of our own saved moments (2027-01-01).

### Where the running game keeps things

"Twice" is the disassembly's reading of the game's own code and Data Crystal's page, which agree. "Rehearsed" is what this reader gave on
2026-12-31 beside Snes9x's core run alone on the laptop, at 15 stops from power-on to a fight, set beside what the core itself says is there.

| Where | What | Known from |
|---|---|---|
| `7F:F800`, 20 bytes for each of five | Level, HP, most HP, speed, the four strengths, points, weapon, armour, accessory, special moves | Twice |
| `7F:F864`, `7F:F882`, `7F:F8A0` | What can be worn (30), used (30), and kept (15); `FF` for an empty place | Twice |
| `7F:F8AF` to `7F:F8B4` | Coins, FP, most FP, Frog Coins | Twice |
| `7E:FA80`, 128 bytes for each of three | A fight's own HP | Twice |
| `7E:0009`, three bytes | Which part of the game runs: `C0:0283` about, `C2:0656` a fight, `C3:00DF` a page, `FF:A4E2` the parade | The disassembly; all but the parade rehearsed |
| `7E:0058` | Which page: 0 the files, 1 the menu, 2 the map of the world, 3 a shop, 4 saving; 12 and 14 before the title | The disassembly; 1, 2, 12 and 14 rehearsed |
| `7E:0042` | Not 0 while the scenes before the title play real rooms by themselves | The disassembly; rehearsed |
| `00:3180` | The picture: 0 dark. Room, spot and marks change one after the other in the dark | The disassembly; rehearsed |
| `7F:6000`, `7F:7000`, `7F:76B0` | In a fight: his spot, the scripts' numbers and the chests, whose own places the fight uses | The disassembly; rehearsed |
| `7E:0701`, bit 7; `7E:FA0C` | In a fight: the fighters are up; its FP | The disassembly |
| `00:3030` | The room, 9 bits | The disassembly; rehearsed, and seen on the PC |
| `00:3032` | How many walk with him, then who | The disassembly |
| `40:2000`, `40:2002`, `40:2004` | Where he stands: across, down, and how high, 16 to a pixel. `40:2008`, bits 0-2: which way he faces, from right and on clockwise | The disassembly; rehearsed, and the spot seen on the PC |
| `40:3000` to `40:30FF` | The scripts' own numbers and the marks of the story | The disassembly, and the cartridge's scripts |
| `00:3100`, `40:22A0`, 96 bytes each | How many the room has beside him, and each: across, down, height; `+07` bit 7 drawn; `+08` its way; `+20` its place among the pictures; `+52` its event; `+53` a monster's pack; `+58` what it is; `+59` what starts it | The disassembly; against the pictures of 90 moments |
| `00:3490`, 12 bytes each | The pictures in use: the sprite's number first | The same |
| `7E:FC00`, 128 bytes for each of eight | Whom he fights: byte 0, bits 6 and 7, beaten or not there; `+01` its number; `+11` and `+13` HP and most HP | The disassembly; against the pictures of five fights |
| `40:3D80` | A bit for each chest, out once it is opened | The disassembly; two rehearsed, one of them seen on the PC |

### What the runs proved

RetroArch's Snes9x on the gaming PC, silent and without a screen, 2026-12-31, on the cartridge named above. The presses were tried in the emulator's core
before and followed blind. The save states are of our own play from a new game, nothing in them changed by hand; they and the pictures aren't in this repo.

- `first`: the core's reader alone. The room, his spot and a mark of the story agreed with three pictures. No group counts it.
- `second` (`verify/super-mario-rpg-second.steps`, folder `pc3`): this reader beside the screen, 29 pictures. In a fight with Mallow neither had HP then, for the
  reader took the fighters to stand in the order they walk in. It finds each by number since.
- `third` (`verify/super-mario-rpg-third.steps`, folder `pc4`): the reader as it is now, 19 pictures. It agreed with all but the three of the shop's own page for
  putting things on, where what he wears was told only once the page closed ("By design", above). An enemy reached him before the chest it went to open, so
  that chest shows nothing.
- `play`: on a laptop, the same core alone: three stretches of our own play again with this reader beside it (folders `again-g15`, `again-g32`, `again-g37c`).
- `marks` (2027-01-01): on a laptop, the same core alone: the 90 saved moments of our own play, each read by this reader, and the marks laid over the picture of the same moment.

| Group | Run | What agreed |
|---|---|---|
| `place` | all | Mario's Pad, Mushroom Way, Mushroom Kingdom with its shop and castle, Bandit's Way; the map of the world as none of them; the title told as no play; a fight and a menu kept their place |
| `position` | `second` | His spot as he walked on Mario's Pad: 18 pixels across and 10 up, then 19 up, by the reader and by the pictures. Facing right, left, to the front, and slanting to the front right and the back left |
| `party` | `second`, `third` | Level 1 and 2 with HP and most HP: in a fight 20, then 17 after a blow; in the menu 17, and 20 after a Mushroom, which the reader has once the menu closes; Mallow beside Mario in the menu, and in a fight 20, then 11 after a blow, as the screen had it |
| `gear` | `third` | Hammer, Shirt and Antidote Pin once he had put them on and left, as the menu's page of what he wears had them |
| `coins` | `second`, `third` | 0 in the menu; 54 in the shop, 50 once a Mushroom was bought, 47 and 19 as a Shirt and an Antidote Pin were; FP 10 beside the special moves in a fight, and 7 in the menu at a later moment |
| `bag` | `second`, `third` | A Mushroom; the Shirt and the pin once bought, and each gone from the bag as it was put on |
| `story` | `play`, `third` | Next went on as the game set the marks: once Toad had sent him off from Mario's Pad, once the chancellor had spoken, and once Mallow had joined. In each saved moment the marks fit how far the game was |
| `chests` | `second` | A bit went out as a chest was struck, by the reader alone: no picture shows it |
| `around` | `marks` | In 16 pictures of eight rooms each mark lay at the feet of the one it names, one of them behind a palm: Goombas, Sky Troopas, a Terrapin, Toads, the chancellor. The Hammer Bro who waits for a fight has none, and nobody has one who isn't drawn |
| `foes` | `marks` | Two Goombas with 16 of 16; one left when the others were beaten; Frogog with 66 of 80 as the screen showed a blow of 14; Bowser and the chain he hangs by |
| `frogCoins` | `third` | 0, as the menu said, and no more than that |
| `hidden` | `second`, `third` | 0, which no screen shows |

**Built, not seen in play:** all that [Caveats](#caveats) lists.
