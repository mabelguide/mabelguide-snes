# Super Mario RPG

Asked for on 2026-12-31. The first piece: the Map drawn from the cartridge's own rooms, from the first fight to Yo’ster Isle. The game is
not offered in the app yet: `plugin/super-mario-rpg/README.md`, "What stands in the way", says why.

## The maps

- **SMRPG-01** Only the US cartridge is taken. Any other file builds nothing, and says why. The list of what is built names no place, and
  the game is known by the id the core makes from the cartridge's own header, letter for letter.
- **SMRPG-02** A room is drawn alone, from the game's own packed drawings, a pixel for a pixel, in the colours it has as it is entered.
  Packed data or a list that goes wrong stops the build.
- **SMRPG-03** The Outline has the ground, water and what stands in the way, each in a colour of its own.
- **SMRPG-04** A spot in the game falls on its own spot of the picture.
- **SMRPG-09** A room that the story changes is one floor, whichever number the game has for it, and no two floors of a place read alike.

## What is marked

- **SMRPG-05** Each way out says where it leads, and one to another place opens that place's map. A way that a script opens is marked too,
  on the ground where it is, and so is a pipe or the like that he goes into. A ride down the river says so, though the river has no map.
- **SMRPG-06** Each treasure chest is marked. What is in it waits for a tap, and is said only where the game's own data says it plainly.
- **SMRPG-07** A chest the game itself counts as hidden is of a kind of its own, off at first.
- **SMRPG-08** Save blocks are marked where they stand.
- **SMRPG-10** Where a way's end depends on the ways he took before, as at a crossroads one can walk round in, the mark says just that and
  names no place. A spot that only starts the same room again, as a race’s end does, is no way out and has no mark; in a room where
  another way depends on those before it, it is the wrong way, and its mark reads as the others do.
