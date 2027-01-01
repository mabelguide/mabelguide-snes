# Super Mario RPG

Asked for on 2026-12-31: the Map drawn from the cartridge's own rooms, from the first fight to the last place, the story in our own words,
and what the cartridge holds of enemies, things and moves. `plugin/super-mario-rpg/README.md`, "What stands in the way", says when the app
offers it.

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
  One that is there again in a later state of its room has several. It is ticked where every one of its openings empties the same one of them,
  by the cartridge's scripts, and else never.
- **SMRPG-08** Save blocks are marked where they stand.
- **SMRPG-10** Where a way's end depends on the ways he took before, as at a crossroads one can walk round in, the mark says just that and
  names no place. A spot that only starts the same room again, as a race’s end does, is no way out and has no mark; in a room where
  another way depends on those before it, it is the wrong way, and its mark reads as the others do.

## The running game

Read, and shown group by group (SMRPG-17).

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
- **SMRPG-17** What is shown is what README.md names a run for, and its Caveats has a line, marked "(untested)", for all of it that no run saw
  the game change.

## The story

- **SMRPG-19** Missions has the story step by step, in our own words. The first step not done is Next. A step ends by any one mark the
  cartridge's own script sets for it, and one passed by is behind him once a later one is done. No mark ends two steps, the last step has
  none, and where the marks aren't read nothing is said to be done.
- **SMRPG-28** A step's mark is one that can't be set before the steps in front of it are done: no scene played earlier sets it, and the way
  to the scene that does is shut until then.
- **SMRPG-20** A step gives the place and the one trick, in a few short sentences. It is read out once he is past it. Nobody he hasn't
  met and no place he hasn't heard of is named before, and nothing that is always drawn tells of what is kept back.
- **SMRPG-21** A side quest is told once it can be done, names nobody and no place too early, and ticks by a mark of its own: one that
  a single event of the cartridge sets, the one that gives the reward or is the thing done, and that no coming into a room sets.
- **SMRPG-22** What can be missed for good says so while it can still be had, and that it is lost once it is. This is said only where the
  cartridge's own scripts close the way to it, and never where it may have been done in an order that leaves no mark.
- **SMRPG-27** The Map marks where Next is, and each side quest that has a spot, on the very spot or person the game's script belongs to.
  A step or side quest that names only a room is marked in the middle of it.
- **SMRPG-34** The Map marks each big fight on the spot or the one that starts it, else in the middle of its room, from when he can come to
  it. Its name, its picture and how he is beaten wait until the fight begins. Where Next ends at that very spot, Next's own mark is there
  until then, and its card has how the fight is won behind a "?", naming nobody, and told outright once the fight is on. It is ticked by the
  step it ends, or by a mark of its own; one whose end the game keeps no mark of is there only while he is fought. Two fought without a rest
  between have one mark, and one that was passed by for good has none. He is still fought while he is out of reach for a moment.
- **SMRPG-35** Each step has a picture of something its own words tell of, and each page of the app one on its tab: the game's own drawings, built
  from the player's cartridge. A step's picture is never whoever its words call somebody.

## Ref

- **SMRPG-23** The special moves of each member, with the level they are learned at and the timed press, are told once that member walks
  with him. Who may still join isn't named.
- **SMRPG-24** An enemy's HP, strengths, weaknesses, what does nothing to it, and what it leaves and how often are the cartridge's own
  numbers, built on the player's PC. An HP of 0 isn't told. Two that share a name are told apart. Those the game never sends into a
  fight are left out.
- **SMRPG-25** An enemy is named once he has been where it lives, or the story is past that place; in one he can walk past, by a mark set in it. A boss is named while he is fought, by who
  stands before him, and after, by a mark that the fight with him alone sets, not while he only waits in his room. One who only comes to a place later isn't named at the first visit.
- **SMRPG-26** What a thing does is told in the game's own line with its numbers, once he has it, in the bag or on somebody; a move's
  once whoever has it walks with him and has learned it.
- **SMRPG-32** An enemy with no advice written for its own fight has what its numbers say: what hurts it twice as much, whether blows or
  special moves do more, and what does nothing. One whose numbers say nothing of the kind has none.
- **SMRPG-33** An enemy's card, in Ref and on the Map, has the game's own drawing of it, and a person's card on the Map has theirs, all built
  from the player's cartridge. One the cartridge has no drawing of goes without.
- **SMRPG-49** That drawing is also the mark on the Map, of an enemy in the field and in a fight, and of a person, as in every game that has them
  _(the maintainer, 2027-01-01)_. One without a drawing keeps the plain mark. A boss not fought yet is a "?" with no picture, and whoever stands
  about is told of in Ref by then.

- **SMRPG-36** The list of enemies can be kept to a place, and opens on the one he is in, or to the bosses. An enemy is under every place whose
  rooms send it into a fight. A place is a choice once he is there or somebody of it is told of.

## Shops, things and the hidden

- **SMRPG-41** The Map marks who sells something and where he can sleep, in the place they stand, with what is sold by name or in a line. The lists are
  the cartridge's own. Whoever only comes once he does something says so. One is marked only while the scripts have them there and selling, and says nothing
  of what they sell later. What a mark says can be read with nothing bought.
- **SMRPG-37** Every thing he holds says how one comes by another, in a line that names no place and nobody: in shops, in chests, from enemies, from side
  quests, or else what it is. Where nothing was found that gives it, the line says only what the cartridge shows: nobody sells or leaves it.
- **SMRPG-38** A shop that sells such a thing, a chest with it and a side quest that gives it are rows of their own: the shop once the story has led him
  there and while its mark is on the Map, a chest once he is through its place and until it is opened, a quest while it can be done. "Show on map" opens
  one of them: a chest or a quest before a shop, and the newest shop first.
- **SMRPG-39** The hidden chests known by room are a list, each told of by its room and place once he is through the place, or has found it, and
  ticked by what its own opening changes. The game's own count in Items opens it. The title says how many of the game's 39 it has.
- **SMRPG-40** How much experience Mario still needs for the next level is told beside his level, from the cartridge's own table, and nothing
  once he is at the last.

## Ref's pages and Chat

- **SMRPG-42** Ref tells how things stood before the game from the start, and the story so far one thing at a time, each once its step is over. Neither names
  who sent the sword, nor those who are only found by looking for them.
- **SMRPG-43** Who is who has the four of the opening from the start and everybody else once he has met them, each with the game's own drawing.
- **SMRPG-44** The buttons of walking, a fight and the mine cart stand on a picture of the pad, the cart's once he has come to it. What no button does alone isn't there.
- **SMRPG-45** A page shows what stands on the screen in a fight: a picture built from the cartridge's drawings, with a number at each part it tells of.
- **SMRPG-46** Chat is told who walks with him, with level, HP and what they wear, the FP, and in a fight who is there, their HP and how one of the story's is
  won. It offers a question only while it fits, and one of a place only there; in a fight only those of the fight. It names nobody he hasn't met.
- **SMRPG-47** Each step has a written hint of three parts: a nudge, then the place or the one trick, then Next's own words. Only the step that is next answers. The nudge names
  no place, and nobody is told to save where there is no block.

- **SMRPG-48** A place counts as visited once the save is past a step that ends in it or beyond it, though this device never saw him there. A place
  no step ends in counts by the step it alone leads to, and one he can leave out by a mark set in it, or only when he is seen there.

## Who is about

- **SMRPG-29** The enemies the game draws in his room are marked where they stand, by name, and none that it doesn't draw. One that the cartridge
  lists with the people, but fights as he touches it, is one too. A boss who stands in his room isn't named before the fight.
- **SMRPG-30** In a fight the Map has those he fights and nobody else, in a row before him, each with its HP. One beaten, hidden or gone isn't
  there, and one that blows do nothing to has no HP shown. Whoever the fight itself calls up, a double or another shape, has his name too. Those the big fights are about are drawn as bosses, and who only comes
  with one isn't, here and in Ref, where each has the advice its own numbers give.
- **SMRPG-31** Whoever the game draws and he can talk to is marked, by the name the game gives them, or by what they are where it gives none.
  Signs, lamps and whoever has nothing to say are not. Nobody is named whose name is the story's to tell.
  Whoever fights him as he talks to them, or as he comes into that room, has a word for what they are and not their name.
