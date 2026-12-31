# Super Mario RPG

<!-- mabel:game-support:start -->

| Game | Builds | Map & Layers | Camera | Live on Map | Pins & Wayfind | Inventory & Missions | Ref & AI |
|---|---|---|---|---|---|---|---|
| [Super Mario RPG](README.md) | `SNES-SUPER-MARIO-RPG.3BB4.v0` (unit) | 2D surfaces · per-room | pan/zoom | — | exits, items, objectives, POIs, notes | —; missions (side+collectibles) | ref (3) |

**1.5 stars: 31%**

Map 9 of 32, Items 0 of 9, Missions 6 of 8, Manual 6 of 14, Chat 0 of 3

<!-- mabel:game-support:end -->

The Map of its thirty-four places, what enemies, things and moves do, and the story in our own words. The maps and the lists are built from the
player's cartridge. The running game is read too, but none of it is shown until a run beside the game's own screen has proved it.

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
  man in Monstro Town who says how many are left. He counts to 39, and 33 are marked: some of those are no chests to the game but have a mark
  of the story for their own. The other six haven't been found in the scripts.
- **Heights:** the cartridge gives a spot's height in steps of 16 pixels, as it does the ground's. Where a way sets him down agrees with the
  ground there nearly everywhere, and each chest hangs three steps or more over the shadow drawn for it. A picture goes up as far as
  its highest chest.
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

Items is made for Mario's HP at the top, coins, Frog Coins and FP, then level, HP and what they wear of each who walks with him, and the bag. A
card there opens what each thing does, and one the special moves learned. None of it is shown before its run ("What the runs proved").

- **The story:** 53 steps in nine chapters, and 27 side quests. Their order and what ends each come from the cartridge's scripts: a mark set by the
  scene that ends it. The words are ours.
- **Why no step ends early:** a later step's mark puts all before it behind him, so each was asked "can this be set too soon?" The map of the world opens
  every place by a mark of the step before, and inside a place the scripts ask for one: the cliff for the landlady's help, the shed before the
  elder is home, the guard at the hot springs for the queen's fall, the bus for the king's word. One did come too soon: the Chancellor marks the
  pond as well as the sewers, so the river ends by the paths its landing opens.
- **Missed for good:** four side quests. The scripts take away the way to them, or whoever gives the reward, once the story goes on. Nothing else was
  found that closes. A thing that wasn't found is not proof that there is none.
- **Enemies:** HP, strengths, weaknesses, what they leave and what a Yoshi Cookie gives are the cartridge's. Where each is met comes from the
  fights of each room and script. Left out, for no room or script sends them: Goby, Wiggler, Jabit, Springer, Drill Bit, Mokura, Formless and
  Merlin.
- **Things and moves:** the numbers and the game's own line for each. When a move is learned is the cartridge's.
- **Known from the game, not from the cartridge,** and to be seen in play: that turning the control pad helps Sleepy Time, Mute, Terrorize, Poison Gas and
  Snowy; that the bonus that jumps up and down at a new level is worth more; and several of the tips against a boss.

By design:

- In the menu HP stays what it was until the menu closes, as the game keeps it.
- Three things have a word of ours before their own name, for the game calls two of them the same: Lucky Hammer, Full Beetle
  Box and Odd Mushroom.
- Two enemies of one name are told apart by their HP or a number.

## Limitations

- **Not tracked:** whether the story ticks as it is played. No step was seen to in a run.
- **Not tracked:** 23 of the 161 chests marked. Each is there again in a later state of its room, with a mark of its own in the game for each.
- **Not shown:** the river itself in Midas River, and Booster Hill: they are ridden and run down. The ways there say "Down Midas River" and
  "To Booster Hill" and open nothing.
- **Not shown:** the way back up out of the Forest Maze's burrows, where a script and not a spot takes him out.
- **Not shown:** where he is, what he carries, HP, the story, and whether a chest is empty: all of it is read, and waits for its run.
- **Not shown:** how many of a thing are in the bag.
- **Not shown:** what is in a chest whose own script decides it: the castle's vault and one in the sewers.
- **Can be wrong:** the desert's sinkholes are marked where they are as a room is entered. Whether they move hasn't been looked at.
- **Can be wrong:** in Booster Tower the Railway's picture has a sliver of another room at its right.
- **Can be wrong:** where one can get to is followed over the ground's squares, not over how high he jumps, so the Outline can have a ledge
  he never stands on.
- **Can be wrong:** a room is drawn as it is entered. A sewer whose water the story lets out is drawn one way.

## Verification

- Beside the game's own screen on the gaming PC, two short runs (2026-12-31): "What the runs proved".
- Unit tests on a made-up cartridge and a made-up running game, and tests on the real cartridge that run where one is there.
- Built from the real cartridge in Mabel's own sandbox (2026-12-31): all 34 places and both lists, none failed, in nine minutes on a busy
  12-core laptop; the slowest place alone took under two; 11 MB.
- In the app at a phone's and an iPad's size (2026-12-31), fed made-up moments of the story. Mabel itself wasn't open beside the running game.

### Where the running game keeps things

"Twice" is the disassembly's reading of the game's own code and Data Crystal's page, which agree. "Rehearsed" is what this reader gave on
2026-12-31 beside Snes9x's core run alone on the laptop, at 15 stops from power-on to a fight, set beside what the core itself says is there.

| Where | What | Known from |
|---|---|---|
| `7F:F800`, 20 bytes for each of five | Level, HP, most HP, speed, the four strengths, points, weapon, armour, accessory, special moves | Twice |
| `7F:F864`, `7F:F882`, `7F:F8A0` | What can be worn (30), used (30), and kept (15); `FF` for an empty place | Twice |
| `7F:F8AF` to `7F:F8B4` | Coins, FP, most FP, Frog Coins | Twice |
| `7E:FA80`, 128 bytes for each of three; `7E:FC00`, the same for each enemy | A fight's own HP | Twice |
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
| `40:3D80` | A bit for each chest, out once it is opened | The disassembly; two rehearsed, one of them seen on the PC |

### What the runs proved

The run on the gaming PC on 2026-12-31 was the core's reader alone: the room, his spot and a mark of the story agreed with the screen in
three pictures.

This reader then ran there beside the screen, over 29 pictures from saved moments of our own play. Agreed with the screen:

- the place, on Mario's Pad, Mushroom Way and in the Mushroom Kingdom, his spot as he walked, and four of the eight ways he can face;
- level, HP and most HP of Mario alone, about and in a fight, and of Mario and Mallow in the menu;
- coins at a chest and in a shop, and FP before and after a special move;
- Mushrooms in the bag;
- one chest's mark, as it was opened.

Not so: in a fight with Mallow neither had HP, for the reader took the fighters to stand in the order they walk in. It finds each by
number now, which has been seen on the laptop only. Not looked at: what each wears, Frog Coins, the story's marks and the hidden chests found.
Nothing is shown yet (`evidence.ts`), so the table is empty.

| Group | Run |
|---|---|
