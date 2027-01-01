/*
 * Which of the values the reader reads are shown. A group is added once README.md names the run
 * that looked at it, and a line for what of it is untested (.claude/rules/memory-offsets.md).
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
    /* the bags: what they wear, and the things they carry with how many of each */
    'carried',
    /* which spells the girl and the sprite have */
    'spells',
    /* the marks of the story: steps, seeds, chests, and how many orbs of each kind were found */
    'story',
    /* who is near: enemies with their HP, people, and the two the player doesn't lead */
    'around',
] as const;

export type EvidenceGroup = (typeof EVIDENCE_GROUPS)[number];

/** Every group on: for the reader's tests, and for a run that is to prove one. */
export const ALL_GROUPS: ReadonlySet<EvidenceGroup> = new Set(EVIDENCE_GROUPS);

/** What ships. The runs of 2026-12-31 proved a part of each group; what no run saw the game change ships
 * untested, from a named source or the cartridge's own orders, and README.md's Caveats has a line for
 * each. */
export const TRACKED: ReadonlySet<EvidenceGroup> = ALL_GROUPS;
