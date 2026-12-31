import { guardNotNull } from '@mabelguide/sdk';

/** The value, once it is known to be there. */
export function need<T>(value: T | null | undefined, message: string): T {
    guardNotNull(value, message);
    return value;
}
