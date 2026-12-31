# Super Mario RPG

Asked for on 2026-12-31. The first piece: the Map drawn from the cartridge's own rooms, from the first fight to the last place. The game is
not offered in the app yet: `plugin/super-mario-rpg/README.md`, "What stands in the way", says why.

## The maps

- **SMRPG-01** Only the US cartridge is taken. Any other file builds nothing, and says why. The list of what is built names no place, and
  the game is known by the id the core makes from the cartridge's own header, letter for letter.
- **SMRPG-02** A room is drawn alone, from the game's own packed drawings, a pixel for a pixel, in the colours it has as it is entered.
  Packed data or a list that goes wrong stops the build. A room whose pieces hang apart in the air is all that is within its edges, and a sky
  behind them doesn’t make two rooms one. A room only a script comes into is drawn from the spot it sets him down on.
- **SMRPG-03** The Outline has the ground, water and what stands in the way, each in a colour of its own. A room wholly under water has its
  bed there, for the surface is above it.
- **SMRPG-04** A spot in the game falls on its own spot of the picture, its height counted in, and the picture goes up as far as the chest
  that hangs highest.
- **SMRPG-09** A room that the story changes is one floor, whichever number the game has for it, and no two floors of a place read alike.

## What is marked

- **SMRPG-05** Each way out says where it leads, and one to another place opens that place's map. A way that a script opens is marked too,
  and so is a pipe or the like that he goes into, once it is there. Each stands as high as he does there: under a bridge or on it, in a
  doorway or in the side of a ledge. A ride, down the river or to the hill, says so, though what is ridden has no map. Who only plays a
  scene is no way out, nor is a way of the room beside it on the same sheet. A way to the map of the world says that, though a scene of the story takes its place once.
- **SMRPG-06** Each treasure chest is marked. What is in it waits for a tap, and is said only where the game's own data says it plainly.
- **SMRPG-07** What the game itself counts as a hidden chest is of a kind of its own, off at first, a chest or not: one that is none has a
  mark of the story, which ticks it.
- **SMRPG-18** A chest is ticked once its own mark says it was opened. One with several coins is ticked at the first: the rest are
  gone once he leaves the room. The game numbers its chests from room to room and keeps a mark for each.
  One that is there again in a later state of its room has several, and is never ticked.
- **SMRPG-08** Save blocks are marked where they stand.
- **SMRPG-10** Where a way's end depends on the ways he took before, as at a crossroads one can walk round in, the mark says just that and
  names no place. A spot that only starts the same room again, as a race’s end does, is no way out and has no mark; in a room where
  another way depends on those before it, it is the wrong way, and its mark reads as the others do.

## The running game

Read, and shown only group by group as a run proves it (SMRPG-17).

- **SMRPG-11** Which part of the game runs decides what is said. Before the title, on the choice of a file and in the scenes the game plays
  by itself, nothing is said of a game. In a menu he stays where he was, and what the menu changes is told. On the map of the world he is
  in none of the places. A page opened in another room than the last one seen, as a save state does, keeps nothing of that one.
- **SMRPG-12** While the picture is dark, and in rides and shows of their own, what was last so stands; before anything was seen, nothing is
  said. A room with no map yet is said to be elsewhere, never one of the places.
- **SMRPG-13** His spot is on the picture where he stands on the screen, his height counted in, and he faces the way he faces there.
- **SMRPG-14** In a fight he stays where he stood, also when Mabel starts in the middle of it. HP and FP are the fight's own once its
  fighters are up; each is found by number, for they needn't stand in the order they walk in, and one of the
  first three who isn't among them has no HP rather than an old one.
- **SMRPG-15** Level, HP and what they wear are told of those who walk with him; the bag is what can be worn, used and kept, together,
  without the basket the game throws things away with, which none of its lists shows.
- **SMRPG-16** A look holds only what was the same twice in a row. When any of it can't be read, or memory has what the game never puts there,
  nothing is said.
- **SMRPG-17** Nothing is shown that README.md names no run for.
