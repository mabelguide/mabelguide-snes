/*
 * Which of the values the reader reads are shown. A group is added once README.md names the run
 * that proved it (.claude/rules/memory-offsets.md). A new one stays out until then.
 */
export const EVIDENCE_GROUPS = [
    /* which part of the game runs, and which room or world he is in: every state needs it */
    'place',
    /* his spot and facing in a room */
    'position',
    /* the same out in a world */
    'worldPosition',
    /* who is in the party: level, HP, MP */
    'party',
    /** how far whoever leads is from the next level */
    'experience',
    'gil',
    'playtime',
    'items',
    'espers',
    /** what each person wears, and the esper they have on */
    'gear',
    /** in a fight: who each enemy is, and their HP */
    'foes',
    /** which spells anybody has learned */
    'spells',
    /** which battles were fought */
    'met',
    /* the marks of the chests opened */
    'chests',
    /* what the story keeps count of */
    'story',
] as const;

export type EvidenceGroup = (typeof EVIDENCE_GROUPS)[number];

export const TRACKED: ReadonlySet<EvidenceGroup> = new Set<EvidenceGroup>([
    'place',
    'position',
    'worldPosition',
    'party',
    'experience',
    'gil',
    'playtime',
    'items',
    'espers',
    'gear',
    'foes',
    'spells',
    'met',
    'chests',
    'story',
]);

/** Every group on: for the reader's tests, and for a run that is to prove a new one. */
export const ALL_GROUPS: ReadonlySet<EvidenceGroup> = new Set(EVIDENCE_GROUPS);
