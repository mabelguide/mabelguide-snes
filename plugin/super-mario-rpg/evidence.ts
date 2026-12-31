/*
 * Which of the values the reader reads are shown. A group is added once README.md names the run
 * that proved it (.claude/rules/memory-offsets.md). A new one stays out until then.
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
] as const;

export type EvidenceGroup = (typeof EVIDENCE_GROUPS)[number];

/** Every group on: for the reader's tests, and for a run that is to prove one. */
export const ALL_GROUPS: ReadonlySet<EvidenceGroup> = new Set(EVIDENCE_GROUPS);

/** What ships: nothing, until a run with this reader beside the screen is in README.md. */
export const TRACKED: ReadonlySet<EvidenceGroup> = new Set();
