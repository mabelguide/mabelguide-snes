# Super Mario RPG

**The first piece, not offered in the app.** The maps of thirteen places build from the player's cartridge; nothing is read from the running
game yet, and nothing here has been seen beside it.

## What stands in the way

The cartridge has a second processor of its own, the SA-1. The room he is in, where he stands and every mark of the story are kept in
that chip's 2 KB (`00:3000` to `00:37FF`) and the cartridge's 32 KB (`40:0000` to `40:7FFF`), not in the console's own memory. The Mabel
that is out refuses such a cartridge; the next one reads both. A plugin can't ask for that Mabel by today's sdk number, so **the next sdk
release is this game's `minSdk`**: set it in `plugin/manifest.json` in the change that lists the game in `plugin/live.ts`,
`plugin/assets.ts` and the manifest, and not before.

## Builds & Asset Extraction

- US cartridge, the only version looked at: sha1 `a4f7539054c359fe3f360b0e6b72e394439fe9df`, 4 MB, matched by its title, checksum and version byte.

This repo holds names, addresses and formats only: no pictures, maps or text of the game's.

| Source | Licence | What was taken |
|---|---|---|
| The player's own cartridge | | Every list and address below was tried on it |
| verdite-project/super-mario-rpg-disasm | MIT | How blocks are packed, how a room is drawn, its lists, and what the scripts' orders are, written in TypeScript from its documents (`THIRD_PARTY_NOTICES.md`); where the running game keeps things |
| Stef Kischak's smrpgpatchbuilder | MIT | Facts only: names of marks and rooms. They are for a changed game, and several are wrong for this one, so none was used without the cartridge's script |
| Dorkmaster Flek's smrpg_web_randomizer, SMRPG-AP-Tracker | MIT | Facts only: which chests there are |
| LazyShell | AGPL-3.0 | Facts only |
| Data Crystal's page of the game | Not looked into, so treated as closed | Facts only: where the running game keeps things, a second time |

No player's guide was read.

## Map

- **Thirteen places, 84 floors:** Bowser's Keep as it is at the start, Mario's Pad, Mushroom Way, Mushroom Kingdom, Bandit's Way, Kero
  Sewers, Midas River's landing, Tadpole Pond, Rose Way, Rose Town, Forest Maze, Pipe Vault and Yo'ster Isle.
  The game has 510 rooms; the others draw too, but have no place or name yet.
- **One floor, several numbers.** The story gives a room a new number when it changes what is in it. Rooms whose pictures are the same to
  the pixel are one floor; the town under attack differs only in its picture's details, and is drawn as it is in peace.
- **Render** is the game's own drawing. **Outline** is where one can get to from the room's ways in, with the walls that stop one.
- **Pins:** ways out, treasure chests, hidden chests (off at first) and save blocks. A chest is hidden when its script counts it for the
  man in Monstro Town who says how many are left; there are 39 in the whole game.
- **Names** of the rooms are ours, by what is there or where it lies.

## Where the running game keeps things

None of it was seen in a run of ours. "Twice" is the disassembly's reading of the game's own code and Data Crystal's page, which agree.

| Where | What | Known from |
|---|---|---|
| `7F:F800`, 20 bytes for each of five | Level, HP, most HP, speed, the four strengths, points, weapon, armour, accessory, special moves | Twice |
| `7F:F864`, `7F:F882`, `7F:F8A0` | What can be worn (30), used (30), and kept (15); `FF` for an empty place | Twice |
| `7F:F8AF` to `7F:F8B4` | Coins, FP, most FP, Frog Coins | Twice |
| `7E:FA80`, 128 bytes for each of three; `7E:FC00`, the same for each enemy | A fight's own HP | Twice |
| `7E:0009` | Which part of the game runs: about, in a fight, in the menu | The disassembly |
| `00:3030` | The room, 9 bits | The disassembly |
| `00:3032` | How many walk with him, then who | The disassembly |
| `40:2000`, `40:2002`, `40:2004` | Where he stands: across, down, and how high, 16 to a pixel | The disassembly |
| `40:3000` to `40:30FF` | The scripts' own numbers and the marks of the story | The disassembly, and the cartridge's scripts |
| `40:3D80` | Which chests still hold something | The disassembly |

## Limitations

- **Not shown:** the river itself in Midas River, whose two ways in say "Down Midas River" and open nothing: its falls and tunnels are ridden down, and share one sheet.
- **Not shown:** the way back up out of the Forest Maze's burrows, where a script and not a spot takes him out.
- **By design:** the Crossroads in the Forest Maze doesn't say which way is right. Each way counts those taken before it.
- **Not shown:** where he is, what he carries, HP, the story, and whether a chest is empty.
- **Not shown:** what is in a chest whose own script decides it: the castle's vault and one in the sewers.
- **Can be wrong:** in the keep's throne room the picture goes past the floor, for the chandeliers above it are part of the same sheet.
- **Can be wrong:** where one can get to is followed over the ground's squares, not over how high he jumps, so the Outline can have a ledge
  he never stands on.
- **Can be wrong:** a room is drawn as it is entered. A sewer whose water the story lets out is drawn one way.
