/*
 * Who stands at the desk of each hotel and each hospital, by the game's own numbers. Numbers only: the cartridge test holds each to
 * the room they stand in.
 */

export const DESKS = [
    { label: 'Hotel desk', people: [58, 256, 408, 483, 890, 1020, 1124, 1372] },
    { label: 'Hospital desk', people: [110, 264, 410, 499, 914, 1047, 1131, 1364] },
] as const;

export const findDesk = (person: number) =>
    DESKS.find(({ people }) => people.some(id => id === person));
