/* The five, by the numbers the game has for them, and what the state calls each one's values. */

export const MEMBERS = ['Mario', 'Toadstool', 'Bowser', 'Geno', 'Mallow'] as const;

export const STRENGTHS = ['level', 'hp', 'maxHp'] as const;
export const WORN = ['weapon', 'armour', 'accessory'] as const;
export type MemberKey = (typeof STRENGTHS)[number] | (typeof WORN)[number];

/** A member's own counter: a counter has one label, and it says whose it is. */
export const memberCounter = (who: number, key: MemberKey): string => `member${who}_${key}`;
/** Whether a member walks with him, by number: 1 is with him. */
export const withHim = (who: number): string => `member${who}_with`;
