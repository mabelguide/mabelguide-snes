/*
 * Which of the values the reader reads are shown. A group is added once README.md names the run
 * that proved it (.claude/rules/memory-offsets.md). A new one stays out until then.
 */
export const EVIDENCE_GROUPS = [
    /* which map one is on: every state needs it */
    'place',
    /* the spot and facing, on a map and in flight */
    'position',
    /* who is in the party, their levels, HP and MP */
    'party',
    'money',
    /* which kinds of weapon are found, how far each is forged, and who holds which */
    'weapons',
    /* which spells the girl and the sprite have */
    'spells',
    /* the marks of the story: steps, seeds, chests, and how many orbs of each kind were found */
    'story',
] as const;

export type EvidenceGroup = (typeof EVIDENCE_GROUPS)[number];

/** Every group on: for the reader's tests, and for a run that is to prove one. */
export const ALL_GROUPS: ReadonlySet<EvidenceGroup> = new Set(EVIDENCE_GROUPS);

/** What ships: all of it, by the runs of 2026-12-31. */
export const TRACKED: ReadonlySet<EvidenceGroup> = ALL_GROUPS;
