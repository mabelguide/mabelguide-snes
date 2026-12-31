import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { need } from '../console/need.js';
import { BOSSES, ENEMY_RECORD, ROM } from './addresses.js';
import { doorsNamed } from './blocks.js';
import { ENEMIES } from './enemy-list.js';
import { Rom } from './rom.js';
import { beingsIn, findRooms } from './rooms.js';
import { FakeGame } from './running.fixtures.js';

/*
 * Who the plugin says is in the room, over a whole run of the game: work RAM as it was, a file every
 * so many frames, against the cartridge that ran (.env.local.example says how to make one).
 */

const CARTRIDGE = process.env.SUPER_METROID_ROM;
const RUN = process.env.SUPER_METROID_RUN;
const RUN_MS = 300_000;

const kindsOf = (label: string, notes: string | undefined): readonly number[] =>
    ENEMIES.find(e => e.key === notes)?.kinds ?? BOSSES.filter(b => b.name === label).map(b => b.being);

describe.runIf(CARTRIDGE && RUN)('a whole run of the real game', () => {
    it(
        'SMETROID-43, SMETROID-45: each enemy is one the room has, with no more health than its kind has',
        () => {
            const rom = new Rom(new Uint8Array(fs.readFileSync(need(CARTRIDGE, 'no cartridge'))));
            const rooms = new Map(findRooms(rom, doorsNamed).map(room => [room.id, room]));
            const dir = need(RUN, 'no run');
            const files = fs.readdirSync(dir).filter(f => f.endsWith('.ram')).sort();
            const game = new FakeGame();
            const met = new Set<string>();
            const wrong: string[] = [];
            const short = new Map<string, string>();
            for (const file of files) {
                game.ram.set(fs.readFileSync(path.join(dir, file)));
                const state = game.state();
                for (const { label, notes, health } of state?.enemies ?? []) {
                    const room = need(rooms.get(need(state?.position?.roomId, file)), file);
                    const lives = new Set(room.states.flatMap(s => beingsIn(rom, s).map(b => b.id)));
                    const kind = kindsOf(label, notes).find(k => lives.has(k));
                    met.add(notes ?? label);
                    if (kind === undefined) wrong.push(`${file}: ${label} isn't in this room`);
                    const most = rom.word((ROM.enemies | (kind ?? 0)) + ENEMY_RECORD.health);
                    if (health?.full !== undefined && health.full < most)
                        short.set(notes ?? label, `${health.full} of ${most}`);
                    if (Math.max(health?.left ?? 0, health?.full ?? 0) > most)
                        wrong.push(`${file}: ${label} has more health than its kind`);
                }
            }
            expect(wrong).toEqual([]);
            /*
             * One shot between two files a second apart was hurt before it was first seen: that is told
             * of here and not refused, for Mabel looks many times a second.
             */
            for (const [who, learnt] of short) console.warn(`learnt too little health: ${who}, ${learnt}`);
            /* a run that met nobody would have shown nothing */
            expect(met.size).toBeGreaterThan(0);
        },
        RUN_MS,
    );
});
