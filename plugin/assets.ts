import type { PluginAssetsModule } from '@mabelguide/sdk/plugin';
import { linkToThePastExtractor } from './a-link-to-the-past/extractor.js';
import { GAME_ID as LINK_TO_THE_PAST } from './a-link-to-the-past/game-id.js';
import { earthboundExtractor } from './earthbound/extractor.js';
import { GAME_ID as EARTHBOUND } from './earthbound/game-id.js';
import { finalFantasyViExtractor } from './final-fantasy-vi/extractor.js';
import { GAME_ID as FINAL_FANTASY_VI } from './final-fantasy-vi/game-id.js';
import { superMarioRpgExtractor } from './super-mario-rpg/extractor.js';
import { GAME_ID as SUPER_MARIO_RPG } from './super-mario-rpg/game-id.js';
import { secretOfManaExtractor } from './secret-of-mana/extractor.js';
import { GAME_ID as SECRET_OF_MANA } from './secret-of-mana/game-id.js';
import { superMetroidExtractor } from './super-metroid/extractor.js';
import { GAME_ID as SUPER_METROID } from './super-metroid/game-id.js';

const assets: PluginAssetsModule = {
    id: 'snes',
    extractors: new Map([
        [LINK_TO_THE_PAST, linkToThePastExtractor],
        [SUPER_METROID, superMetroidExtractor],
        [FINAL_FANTASY_VI, finalFantasyViExtractor],
        [EARTHBOUND, earthboundExtractor],
        [SUPER_MARIO_RPG, superMarioRpgExtractor],
        [SECRET_OF_MANA, secretOfManaExtractor],
    ]),
};
export default assets;
