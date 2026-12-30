"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readers = exports.mood = exports.nukes = void 0;
const standing_1 = require("@civ-clone/base-diplomacy/lib/standing");
const Scales_1 = require("@civ-clone/base-leader-personality/Scales");
const Detonates_1 = require("@civ-clone/base-unit-trait-detonates/Detonates");
const playerPlace_1 = require("@civ-clone/base-leader-personality/lib/playerPlace");
const senate_1 = require("@civ-clone/base-government-senate/lib/senate");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const level_1 = require("@civ-clone/civ2-difficulty/level");
/** Units that `Detonates`: Civilization II's nuclear missiles. */
const nukes = (dependencies, player) => (0, standing_1.unitCount)(dependencies, player, (unit) => unit.hasTrait(Detonates_1.default));
exports.nukes = nukes;
/**
 * The leader's attack attitude from @LEADERS, as civ2-civilization gives it: 1 Aggressive, −1 Friendly (rational), 0
 *  otherwise. Read as how bold the leader is, which goes by its aggression until a player is given a place of its own
 *  there (civ-clone/web-renderer#2361).
 */
const mood = (dependencies, player) => (0, playerPlace_1.roundedPlayerPlace)(dependencies.traitRegistry, player, Scales_1.BoldnessScale);
exports.mood = mood;
/**
 * What `base-diplomacy` reads about Civilization II's content: the human, nuclear units, the leader's attack attitude,
 *  the difficulty level, and the Senate: whether `player`'s Senate stops it breaking a treaty with `other`, through the
 *  game's `SenateIntervenes` rules (civ2-diplomacy's own answers with Civilization II's roll, `lib/senate`).
 */
const readers = (dependencies) => ({
    isHuman: (player) => (0, isHuman_1.default)(player, dependencies.clientRegistry),
    nuclear: (player) => (0, exports.nukes)(dependencies, player),
    mood: (player) => (0, exports.mood)(dependencies, player),
    hasSenate: (player, other) => (0, senate_1.default)(player, other, { reason: 'break-treaty' }, dependencies.ruleRegistry),
    level: () => (0, level_1.levelOf)(dependencies.gameDifficultyRegistry),
});
exports.readers = readers;
exports.default = exports.readers;
//# sourceMappingURL=readers.js.map