/*
 * Which of the values the reader reads are shown. A group is added once README.md names the run
 * that looked at it, or has a line for it as untested (.claude/rules/memory-offsets.md).
 */
export const EVIDENCE_GROUPS = [
    /* which part of the game runs, and which room he is in: every state needs it */
    'place',
    /* his spot and facing */
    'position',
    /* who walks with him, with level and HP */
    'party',
    /* what each of them wears */
    'gear',
    /* coins and FP */
    'coins',
    'frogCoins',
    /* what is in the bag */
    'bag',
    /* the marks of the story */
    'story',
    /* how many hidden chests were found */
    'hidden',
    /* which chests were not opened yet */
    'chests',
    /* who and what is about in the room: enemies, and people to talk to */
    'around',
    /* whom he fights, with HP */
    'foes',
] as const;

export type EvidenceGroup = (typeof EVIDENCE_GROUPS)[number];

/** Every group on: for the reader's tests, and for a run that is to prove one. */
export const ALL_GROUPS: ReadonlySet<EvidenceGroup> = new Set(EVIDENCE_GROUPS);

/** What ships. The runs of 2026-12-31 saw a part of most groups agree with the screen; what no run saw the
 * game change ships untested, from the disassembly or the cartridge's own scripts, and README.md's
 * Caveats has a line for each. */
export const TRACKED: ReadonlySet<EvidenceGroup> = ALL_GROUPS;
