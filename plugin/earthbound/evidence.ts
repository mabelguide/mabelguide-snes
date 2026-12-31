/*
 * Which of the values the reader reads are shown. A group is added once README.md names the run
 * that proved it (.claude/rules/memory-offsets.md). A new one stays out until then.
 */
export const EVIDENCE_GROUPS = [
    /* which place he is in: every state needs it */
    'place',
    /* his spot, facing and room */
    'position',
    /* who walks with him, their levels, and HP and PP as the meters show them */
    'party',
    /* what he has on him, and in the bank */
    'money',
    /* what each of them carries and wears */
    'things',
    /* what is with Escargo Express */
    'stored',
    /* what the story keeps count of: the presents opened are among it */
    'story',
] as const;

export type EvidenceGroup = (typeof EVIDENCE_GROUPS)[number];

/** None yet: nothing of this game has been read beside its screen. */
export const TRACKED: ReadonlySet<EvidenceGroup> = new Set<EvidenceGroup>();

/** Every group on: for the reader's tests, and for a run that is to prove one. */
export const ALL_GROUPS: ReadonlySet<EvidenceGroup> = new Set(EVIDENCE_GROUPS);
