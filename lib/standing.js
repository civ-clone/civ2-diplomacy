"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gangUpLeader = exports.others = exports.hostile = exports.vendetta = exports.inContact = exports.atWar = exports.atPeace = exports.allied = exports.treaty = exports.civilize = exports.expand = exports.daring = exports.attack = exports.cities = exports.knows = exports.advanceCount = exports.strength = exports.rank = exports.human = exports.level = exports.KING = exports.PRINCE = exports.WARLORD = exports.CHIEFTAIN = void 0;
const treatyLevel_1 = require("@civ-clone/base-diplomacy/lib/treatyLevel");
const standing_1 = require("@civ-clone/base-diplomacy/lib/standing");
const Scales_1 = require("@civ-clone/base-leader-personality/Scales");
const LeaderScale_1 = require("@civ-clone/core-civilization/LeaderScale");
const Contact_1 = require("@civ-clone/base-diplomacy-interaction-contact/Contact");
const holds_1 = require("@civ-clone/library-diplomacy/lib/holds");
const isHuman_1 = require("@civ-clone/civ2-difficulty/isHuman");
const spaceRace_1 = require("./spaceRace");
const playerPlace_1 = require("@civ-clone/base-leader-personality/lib/playerPlace");
const rank_1 = require("@civ-clone/core-power/lib/rank");
const level_1 = require("@civ-clone/civ2-difficulty/level");
// What Civilization II's talks read about the players, in the original's terms (OpenCiv2 `diplomacy.cpp`): the power
//  rank (7 the strongest), military strength, advances known, the leader's three @LEADERS attitudes, and the treaty
//  between two players.
/** Chieftain, the easiest level. */
exports.CHIEFTAIN = 0;
exports.WARLORD = 1;
exports.PRINCE = 2;
exports.KING = 3;
/** The game's level, 0 (Chieftain) to 5 (Deity). */
const level = (dependencies) => (0, level_1.levelOf)(dependencies.gameDifficultyRegistry);
exports.level = level;
/** Whether a person plays `player`. */
const human = (dependencies, player) => (0, isHuman_1.default)(player, dependencies.clientRegistry);
exports.human = human;
/** `game.power_rank`: 7 for the strongest civilization, one less for each below it. */
const rank = (dependencies, player) => (0, standing_1.rankFromTop)(dependencies, player, 7);
exports.rank = rank;
/** `military_strength`: the attack and defence of every unit. */
const strength = (dependencies, player) => (0, standing_1.power)(dependencies, player);
exports.strength = strength;
/** `num_advances`. */
const advanceCount = (dependencies, player) => {
    try {
        return dependencies.playerResearchRegistry.getByPlayer(player).complete()
            .length;
    }
    catch (e) {
        return 0;
    }
};
exports.advanceCount = advanceCount;
/** Whether `player` knows `AdvanceType`. */
const knows = (dependencies, player, AdvanceType) => {
    try {
        return dependencies.playerResearchRegistry
            .getByPlayer(player)
            .completed(AdvanceType);
    }
    catch (e) {
        return false;
    }
};
exports.knows = knows;
exports.cities = standing_1.cityCount;
/**
 * The leader's attack attitude: 1 aggressive, −1 friendly (rational), 0 otherwise. Read as how bold the leader is, as
 *  `readers`' `mood` is.
 */
const attack = (dependencies, player) => (0, playerPlace_1.roundedPlayerPlace)(dependencies.traitRegistry, player, Scales_1.BoldnessScale);
exports.attack = attack;
// How many of the original's steps a place of a player's own is worth to `daring`.
const DARING_STEPS = 4;
/**
 * How far a leader's attack attitude moves the strength a player wants before it feels safe from another it shares land
 *  with, and so whether it settles for peace, and whether it calls an ally to a war. The original's leaders move it by
 *  one step. A player with a place of its own on the scale moves it by up to four, in whole steps, as it's compared with
 *  a whole number (civ-clone/web-renderer#2361). Between a cautious leader and a bold one, a step each way made peace in
 *  69% and 63% of eight measured games' meetings; four each way would have made it in 74% and 29%.
 */
const daring = (dependencies, player) => {
    const own = (0, playerPlace_1.ownPlace)(player, Scales_1.BoldnessScale);
    return own === null
        ? (0, exports.attack)(dependencies, player)
        : (0, playerPlace_1.roundedPlace)(own * DARING_STEPS);
};
exports.daring = daring;
/** The leader's expansion attitude: 1 expansionist, −1 perfectionist, 0 otherwise. */
const expand = (dependencies, player) => (0, playerPlace_1.roundedPlayerPlace)(dependencies.traitRegistry, player, LeaderScale_1.DevelopmentScale);
exports.expand = expand;
/** The leader's civilization attitude: 1 civilized, −1 militaristic, 0 otherwise. */
const civilize = (dependencies, player) => 0 - (0, playerPlace_1.roundedPlayerPlace)(dependencies.traitRegistry, player, LeaderScale_1.MilitarismScale);
exports.civilize = civilize;
/** The treaty between the two (`base-diplomacy`'s `TreatyLevel`). */
const treaty = (dependencies, player, other) => (0, treatyLevel_1.treatyLevel)(dependencies, player, other);
exports.treaty = treaty;
const allied = (dependencies, player, other) => (0, treatyLevel_1.hasTreatyLevel)(dependencies, player, other, treatyLevel_1.TreatyLevel.Alliance);
exports.allied = allied;
const atPeace = (dependencies, player, other) => (0, treatyLevel_1.hasTreatyLevel)(dependencies, player, other, treatyLevel_1.TreatyLevel.Peace);
exports.atPeace = atPeace;
/** At war: a `War` in force and no treaty (`TREATY_WAR`). */
const atWar = (dependencies, player, other) => (0, exports.treaty)(dependencies, player, other) === treatyLevel_1.TreatyLevel.War;
exports.atWar = atWar;
/** Whether the two have made contact (`TREATY_CONTACT`): a `Contact` between them. */
const inContact = (dependencies, player, other) => dependencies.interactionRegistry
    .getByPlayers(player, other)
    .some((interaction) => interaction instanceof Contact_1.default);
exports.inContact = inContact;
/** Whether `holder` holds a vendetta against `against` (`TREATY_VENDETTA`). */
const vendetta = (dependencies, holder, against) => (0, holds_1.hasVendetta)(holder, against, dependencies.interactionRegistry);
exports.vendetta = vendetta;
/**
 * `diplo_is_hostile` (`diplomacy.cpp:4216`): at war; or, neither allied nor at peace (a ceasefire counts as neither),
 *  in contact with an attitude above 49.
 */
const hostile = (dependencies, player, other, attitudeOf) => {
    const level = (0, exports.treaty)(dependencies, player, other);
    if (level === treatyLevel_1.TreatyLevel.War) {
        return true;
    }
    return ((level === treatyLevel_1.TreatyLevel.Contact || level === treatyLevel_1.TreatyLevel.Ceasefire) &&
        (0, exports.inContact)(dependencies, player, other) &&
        attitudeOf(player, other) > 49);
};
exports.hostile = hostile;
/** The other players still in the game: every player but `player`. */
const others = (dependencies, ...players) => dependencies.playerRegistry
    .entries()
    .filter((player) => !players.includes(player));
exports.others = others;
/**
 * The person the computer players gang up on (`civ_update_power_ranks`, `civ.cpp:3108-3129`, `GAME_AI_GANG_UP`): the
 *  top-ranked player, when a person, with more than 4 cities and no nuclear weapons, after turn 200 and above
 *  Chieftain; and above King, whatever the turn, a person whose spaceship has launched instead (`lib/spaceRace`'s
 *  `launchedPerson`); else `null`.
 */
const gangUpLeader = (dependencies, nuclear) => {
    const launcher = (0, spaceRace_1.launchedPerson)(dependencies);
    if (launcher !== null) {
        return launcher;
    }
    if (dependencies.turn.value() <= 200 || (0, exports.level)(dependencies) === exports.CHIEFTAIN) {
        return null;
    }
    const [leader] = (0, rank_1.rankings)(dependencies.playerRegistry.entries(), dependencies.ruleRegistry);
    return leader !== undefined &&
        (0, exports.human)(dependencies, leader) &&
        (0, exports.cities)(dependencies, leader) > 4 &&
        nuclear(leader) === 0
        ? leader
        : null;
};
exports.gangUpLeader = gangUpLeader;
//# sourceMappingURL=standing.js.map