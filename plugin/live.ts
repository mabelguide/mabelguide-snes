import type { PluginModule } from '@mabelguide/sdk/plugin';
import { pack as linkToThePast } from './a-link-to-the-past/pack.js';
import { source as linkToThePastSource } from './a-link-to-the-past/source.js';
import { pack as earthbound } from './earthbound/pack.js';
import { source as earthboundSource } from './earthbound/source.js';
import { pack as finalFantasyVi } from './final-fantasy-vi/pack.js';
import { source as finalFantasyViSource } from './final-fantasy-vi/source.js';
import { pack as superMetroid } from './super-metroid/pack.js';
import { source as superMetroidSource } from './super-metroid/source.js';

const plugin: PluginModule = {
    id: 'snes',
    packs: [linkToThePast, superMetroid, finalFantasyVi, earthbound],
    sources: [linkToThePastSource, superMetroidSource, finalFantasyViSource, earthboundSource],
};
export default plugin;
