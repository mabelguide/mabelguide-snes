import { Cpu, type Start } from './cpu.js';

/*
 * The console a loading routine runs on, as far as one needs it: the cartridge, work RAM, the
 * picture chip's memory and the ports that fill it, the multiplier and the block copier. Nothing
 * is drawn, heard or timed. Our own code; it holds nothing of any game.
 */

const WRAM_BYTES = 0x20000;
const VRAM_BYTES = 0x10000;
const SAVE_BYTES = 0x2000;
const PORT_BYTES = 0x8000;
const WRAM_BANK = 0x7e;

const PORT = {
    vramStep: 0x2115,
    vramAddressLow: 0x2116,
    vramAddressHigh: 0x2117,
    vramLow: 0x2118,
    vramHigh: 0x2119,
    wram: 0x2180,
    wramAddress: 0x2181,
    factor: 0x4202,
    multiply: 0x4203,
    dividend: 0x4204,
    divide: 0x4206,
    copy: 0x420b,
    blank: 0x4212,
    quotient: 0x4214,
    product: 0x4216,
    copiers: 0x4300,
} as const;
const COPIERS = 8;
/* which ports of a pair or a group each byte of a copy goes to, by the copier's mode */
const COPY_PATTERNS = [
    [0],
    [0, 1],
    [0, 0],
    [0, 0, 1, 1],
    [0, 1, 2, 3],
    [0, 1, 0, 1],
    [0, 0],
    [0, 0, 1, 1],
] as const;
/* words a VRAM write moves on by */
const VRAM_STEPS = [1, 32, 128, 128] as const;

const at = (bytes: Uint8Array, i: number): number => bytes[i] ?? 0;
const word = (bytes: Uint8Array, i: number): number => at(bytes, i) | (at(bytes, i + 1) << 8);

export class Machine {
    readonly wram = new Uint8Array(WRAM_BYTES);
    readonly vram = new Uint8Array(VRAM_BYTES);
    private readonly save = new Uint8Array(SAVE_BYTES);
    private readonly ports = new Uint8Array(PORT_BYTES);
    private vramAddress = 0;
    private readonly cpu = new Cpu(this);

    /** `rom` is the cartridge without a copier's header, a whole number of 32 KB banks. */
    constructor(private readonly rom: Uint8Array) {}

    /** Runs the cartridge's routine at `address`. */
    run(address: number, start?: Start): void {
        this.cpu.call(address, start);
    }

    /** a word of work RAM */
    word(offset: number): number {
        return word(this.wram, offset);
    }

    read(address: number): number {
        const bank = (address >> 16) & 0xff;
        if (bank === WRAM_BANK || bank === WRAM_BANK + 1) return at(this.wram, address & 0x1ffff);
        const offset = address & 0xffff;
        if (offset >= 0x8000)
            return at(this.rom, (((bank & 0x7f) << 15) | (offset & 0x7fff)) % this.rom.length);
        if ((bank & 0x7f) >= 0x70) return at(this.save, offset & (SAVE_BYTES - 1));
        if ((bank & 0x7f) >= 0x40) return 0;
        return offset < 0x2000 ? at(this.wram, offset) : this.readPort(offset);
    }

    write(address: number, value: number): void {
        const bank = (address >> 16) & 0xff;
        if (bank === WRAM_BANK || bank === WRAM_BANK + 1) {
            this.wram[address & 0x1ffff] = value;
            return;
        }
        const offset = address & 0xffff;
        if (offset >= 0x8000) return;
        if ((bank & 0x7f) >= 0x70) this.save[offset & (SAVE_BYTES - 1)] = value;
        else if ((bank & 0x7f) >= 0x40) return;
        else if (offset < 0x2000) this.wram[offset] = value;
        else this.writePort(offset, value);
    }

    private readPort(port: number): number {
        /* a routine that waits for the screen's blank sees it come and go */
        if (port === PORT.blank) this.ports[port] = at(this.ports, port) ^ 0xc0;
        return at(this.ports, port);
    }

    private writePort(port: number, value: number): void {
        this.ports[port] = value;
        switch (port) {
            case PORT.vramAddressLow:
            case PORT.vramAddressHigh:
                this.vramAddress = word(this.ports, PORT.vramAddressLow);
                return;
            case PORT.vramLow:
            case PORT.vramHigh:
                this.writeVram(port, value);
                return;
            case PORT.wram:
                this.writeThroughPort(value);
                return;
            case PORT.multiply:
                this.setPorts(PORT.product, at(this.ports, PORT.factor) * value);
                return;
            case PORT.divide:
                this.divide(value);
                return;
            case PORT.copy:
                for (let i = 0; i < COPIERS; i++) if ((value >> i) & 1) this.copy(i);
                return;
            default:
                /* the screen, the sound and the pads: kept, and nothing comes of it */
                return;
        }
    }

    private setPorts(port: number, value: number): void {
        this.ports[port] = value;
        this.ports[port + 1] = value >> 8;
    }

    private writeVram(port: number, value: number): void {
        const mode = at(this.ports, PORT.vramStep);
        const isHigh = port === PORT.vramHigh;
        this.vram[(this.vramAddress * 2 + (isHigh ? 1 : 0)) & (VRAM_BYTES - 1)] = value;
        if (((mode & 0x80) !== 0) !== isHigh) return;
        this.vramAddress = (this.vramAddress + (VRAM_STEPS[mode & 3] ?? 1)) & 0xffff;
    }

    private writeThroughPort(value: number): void {
        const to =
            word(this.ports, PORT.wramAddress) | (at(this.ports, PORT.wramAddress + 2) << 16);
        this.wram[to & (WRAM_BYTES - 1)] = value;
        this.setPorts(PORT.wramAddress, to + 1);
        this.ports[PORT.wramAddress + 2] = (to + 1) >> 16;
    }

    private divide(by: number): void {
        const dividend = word(this.ports, PORT.dividend);
        this.setPorts(PORT.quotient, by === 0 ? 0xffff : Math.floor(dividend / by));
        this.setPorts(PORT.product, by === 0 ? dividend : dividend % by);
    }

    private copy(copier: number): void {
        const base = PORT.copiers + copier * 0x10;
        const control = at(this.ports, base);
        const pattern = COPY_PATTERNS[control & 7] ?? COPY_PATTERNS[0];
        const port = 0x2100 + at(this.ports, base + 1);
        const bank = at(this.ports, base + 4) << 16;
        const step = (control & 8) !== 0 ? 0 : (control & 0x10) !== 0 ? -1 : 1;
        const length = word(this.ports, base + 5) || 0x10000;
        let from = word(this.ports, base + 2);
        for (let i = 0; i < length; i++) {
            const to = port + (pattern[i % pattern.length] ?? 0);
            if ((control & 0x80) !== 0) this.write(bank | from, this.readPort(to));
            else this.writePort(to, this.read(bank | from));
            from = (from + step) & 0xffff;
        }
        this.setPorts(base + 5, 0);
    }
}
