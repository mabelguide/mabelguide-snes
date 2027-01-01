/*
 * Who of those who stand in the world starts a fight when one comes near or speaks to them: their own
 * number among the people, whom one fights, and the mark the save makes once it is won. Numbers only;
 * the cartridge test holds each row to that person's own script.
 */

export interface Fight {
    readonly person: number;
    /** the game's own number for the enemy */
    readonly foe: number;
    readonly won: number;
}

const row = ([person, foe, won]: readonly [number, number, number]): Fight => ({
    person,
    foe,
    won,
});
/* people whose numbers and marks go up together */
const rows = (person: number, foe: number, won: number, count: number): Fight[] =>
    Array.from({ length: count }, (_, i) => ({ person: person + i, foe, won: won + i }));

export const FIGHTS: readonly Fight[] = [
    ...(
        [
            [142, 64, 363],
            [143, 134, 364],
            [1, 129, 40],
            [2, 134, 365],
            [7, 64, 697],
            [146, 131, 64],
            [209, 37, 190],
            [67, 228, 105],
            [412, 24, 67],
            [376, 26, 68],
            [451, 41, 191],
            [590, 226, 603],
            [692, 45, 368],
            [688, 45, 366],
            [691, 45, 367],
            [697, 93, 71],
            [705, 90, 193],
            [676, 39, 192],
            [678, 88, 416],
            [679, 88, 417],
            [680, 139, 418],
            [681, 139, 419],
            [682, 113, 420],
            [683, 113, 421],
            [831, 42, 277],
            [832, 42, 278],
            [833, 42, 279],
            [837, 42, 280],
            [838, 42, 281],
            [941, 2, 139],
            [1363, 153, 387],
            [1371, 153, 388],
            [1366, 124, 389],
            [1406, 137, 75],
            [883, 146, 362],
            [889, 140, 361],
            [995, 40, 194],
            [1039, 125, 601],
            [1040, 125, 602],
            [1118, 128, 195],
            [1180, 73, 435],
            [672, 74, 434],
            [1229, 95, 276],
            [1246, 116, 196],
            [1276, 27, 197],
            [1358, 21, 74],
        ] as const
    ).map(row),
    ...rows(73, 54, 289, 5),
    ...rows(385, 1, 351, 6),
    ...rows(879, 140, 357, 4),
    ...rows(1168, 15, 392, 2),
    ...rows(1354, 49, 436, 3),
    /* the old drawings on the walls of the pyramid */
    ...(
        [
            [1172, 15, 394],
            [1173, 15, 395],
            [1174, 15, 396],
            [1176, 15, 397],
            [1178, 15, 398],
            [1181, 15, 399],
            [1182, 15, 400],
            [1183, 15, 401],
            [1185, 15, 402],
            [1186, 15, 403],
            [1188, 15, 404],
            [1189, 15, 405],
            [1190, 15, 406],
            [1170, 16, 407],
            [1171, 16, 408],
            [1175, 16, 409],
            [1177, 16, 410],
            [1179, 16, 411],
            [1184, 16, 412],
            [1187, 16, 413],
            [1191, 16, 414],
            [1192, 16, 415],
        ] as const
    ).map(row),
];

/* Two whose fight no script of whoever stands there starts: who jumps down from his roof as one comes near, and who stood where a
 * trash can is now. Each has a mark once met, as the others have. */
export const SCENE_FIGHTS: readonly Fight[] = [row([334, 110, 66]), row([582, 102, 69])];

const BY_PERSON: ReadonlyMap<number, Fight> = new Map(FIGHTS.map(f => [f.person, f]));
export const findFight = (person: number): Fight | undefined => BY_PERSON.get(person);
/** The same, and the fights of scenes: for a mark that stays where it was. */
export const findFightAt = (person: number): Fight | undefined =>
    findFight(person) ?? SCENE_FIGHTS.find(fight => fight.person === person);

/* a box like any other present: that somebody is in it is the joke */
const IN_A_BOX: ReadonlySet<number> = new Set([680, 681]);
/** Whether he sees whom he will fight before the fight begins. */
export const isInPlainSight = ({ person }: Fight): boolean => !IN_A_BOX.has(person);
