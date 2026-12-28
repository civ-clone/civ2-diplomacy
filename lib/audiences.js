"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.audiencesDue = exports.audienceHeld = exports.askAudience = void 0;
const flags_1 = require("./flags");
const Contact_1 = require("@civ-clone/base-diplomacy-interaction-contact/Contact");
const conductsDiplomacy_1 = require("./conductsDiplomacy");
/**
 * `computer` asks for an audience with `person` (a ceasefire's end, a demand to withdraw, a call for help): marked in
 *  the treaty flags, so a save keeps it until the audience opens (`AUDIENCE_DUE`, cleared by `begin`), and told to
 *  the hosts (`civ2-diplomacy:audience-due`). Without an engine, only marked. Nothing is asked of a player it doesn't
 *  deal with (`conductsDiplomacy`).
 */
const askAudience = (dependencies, computer, person, engine) => {
    if (!(0, conductsDiplomacy_1.default)(dependencies, computer, person)) {
        return;
    }
    (0, flags_1.setFlag)(dependencies, computer, person, flags_1.AUDIENCE_DUE);
    engine === null || engine === void 0 ? void 0 : engine.emit('civ2-diplomacy:audience-due', computer, person);
};
exports.askAudience = askAudience;
/** The audience `computer` asked for with `person` has opened. */
const audienceHeld = (dependencies, computer, person) => (0, flags_1.clearFlag)(dependencies, computer, person, flags_1.AUDIENCE_DUE);
exports.audienceHeld = audienceHeld;
/**
 * The players still in the game, and in contact with `person`, that have asked for an audience with it and not yet had
 *  it. One out of contact isn't offered: its mark is dropped if they meet again (civ-clone/web-renderer#1863).
 */
const audiencesDue = (dependencies, person) => dependencies.playerRegistry
    .entries()
    .filter((computer) => computer !== person &&
    (0, flags_1.hasFlag)(dependencies, computer, person, flags_1.AUDIENCE_DUE) &&
    dependencies.interactionRegistry
        .getByPlayers(computer, person)
        .some((interaction) => interaction instanceof Contact_1.default));
exports.audiencesDue = audiencesDue;
exports.default = exports.audiencesDue;
//# sourceMappingURL=audiences.js.map