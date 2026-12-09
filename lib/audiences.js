"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.audiencesDue = exports.audienceHeld = exports.askAudience = void 0;
const flags_1 = require("./flags");
/**
 * `computer` asks for an audience with `person` (a ceasefire's end, a demand to withdraw, a call for help): marked in
 *  the treaty flags, so a save keeps it until the audience opens (`AUDIENCE_DUE`, cleared by `begin`), and told to
 *  the hosts (`civ2-diplomacy:audience-due`). Without an engine, only marked.
 */
const askAudience = (dependencies, computer, person, engine) => {
    (0, flags_1.setFlag)(dependencies, computer, person, flags_1.AUDIENCE_DUE);
    engine === null || engine === void 0 ? void 0 : engine.emit('civ2-diplomacy:audience-due', computer, person);
};
exports.askAudience = askAudience;
/** The audience `computer` asked for with `person` has opened. */
const audienceHeld = (dependencies, computer, person) => (0, flags_1.clearFlag)(dependencies, computer, person, flags_1.AUDIENCE_DUE);
exports.audienceHeld = audienceHeld;
/** The players still in the game that have asked for an audience with `person` and not yet had it. */
const audiencesDue = (dependencies, person) => dependencies.playerRegistry
    .entries()
    .filter((computer) => computer !== person &&
    (0, flags_1.hasFlag)(dependencies, computer, person, flags_1.AUDIENCE_DUE));
exports.audiencesDue = audiencesDue;
exports.default = exports.audiencesDue;
//# sourceMappingURL=audiences.js.map