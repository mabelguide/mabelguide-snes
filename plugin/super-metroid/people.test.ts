import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { doorsNamed, usedScreens } from './blocks.js';
import { MET } from './people.js';
import { Rom } from './rom.js';
import { beingsIn, findRooms, readLevel, type Room } from './rooms.js';

/* Where they are met, against your own cartridge (.env.local.example). */

const ROM = process.env.SUPER_METROID_ROM;
const SCREEN_PX = 256;
const [CLIMBER, RUNNER] = [0xe5bf, 0xe5ff];
/* the two kinds as they wait in the flight at the end, and the room where they do */
const [CLIMBER_LAST, RUNNER_LAST, FIRST_STATUE] = [0xf2d3, 0xf313, 0x9804];

describe.runIf(ROM)('who she meets, in the real cartridge', () => {
    it('SMETROID-42: is met on squares no other room shares, and the animals stand there', () => {
        const rom = new Rom(new Uint8Array(fs.readFileSync(need(ROM, 'no cartridge'))));
        const rooms = findRooms(rom, doorsNamed);
        const squares = (room: Room): string[] =>
            usedScreens(room, readLevel(rom, room.state.level)).flatMap((is, i) =>
                is ? [`${room.x + (i % room.width)},${room.y + Math.floor(i / room.width)}`] : [],
            );
        const roomOf = (id: number): Room => need(rooms.find(r => r.id === id), id.toString(16));
        for (const { room, at } of Object.values(MET)) {
            const sharing = rooms.filter(
                r => r.area === room.area && at.some(square => squares(r).includes(square.join())),
            );
            expect(sharing.map(r => r.id)).toEqual([room.id]);
        }
        for (const [who, { room, at }] of [[CLIMBER, MET.climbers], [RUNNER, MET.runner]] as const) {
            const inRoom = roomOf(room.id);
            const being = need(beingsIn(rom, inRoom.state).find(b => b.id === who), 'not there');
            const x = inRoom.x + Math.floor(being.x / SCREEN_PX);
            const y = inRoom.y + Math.floor(being.y / SCREEN_PX);
            expect([[x, y]]).toEqual(at);
        }
        /* low on the right of the first statue's room, in one of its states only */
        const last = roomOf(FIRST_STATUE)
            .states.map(state => beingsIn(rom, state))
            .filter(all => all.some(b => b.id === RUNNER_LAST));
        expect(last.map(all => all.map(b => b.id))).toEqual([
            [RUNNER_LAST, CLIMBER_LAST, CLIMBER_LAST, CLIMBER_LAST],
        ]);
        for (const { x, y } of last.flat()) {
            expect(x).toBeGreaterThan(SCREEN_PX / 2);
            expect(y).toBeGreaterThan(SCREEN_PX / 2);
        }
    });
});
