/*
 * Who makes them well for money, by the game's own numbers: the desks of the hotels and the hospitals, and those who do the
 * same elsewhere. Numbers only: the cartridge test holds them to what their scripts do.
 */

export const DESKS = [
    { label: 'Hotel desk', people: [58, 256, 408, 483, 890, 1020, 1124, 1372] },
    { label: 'Hospital desk', people: [110, 264, 410, 499, 914, 1047, 1131, 1364] },
    { label: 'Beds for the night', people: [748, 1298] },
    /* the second sells things too, so his mark is a shop's */
    { label: 'A doctor for money', people: [1224, 1233] },
] as const;

export const findDesk = (person: number) =>
    DESKS.find(({ people }) => people.some(id => id === person));
