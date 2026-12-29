"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConductsDiplomacy = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Whether two players deal with each other as this package's rules have it. They do unless a rule answers `false`
 *  (`conductsDiplomacy`): none of the original's rules do. It is for an add-on with players of its own kind, whose war
 *  and peace it sees to itself.
 *
 * Two who don't are only ever in contact: they hold no talks, ask for no audience, make no alliance or war as their
 *  units meet, count no border incidents, and neither mean to break a treaty nor lose contact as time passes. Nor
 *  does either name the other in its talks with someone else, as an enemy to fight or as one betrayed. What a player
 *  does to the other still counts: an attack, a city taken or a war declared breaks their treaty, and costs what it
 *  costs with anyone.
 */
class ConductsDiplomacy extends Rule_1.default {
}
exports.ConductsDiplomacy = ConductsDiplomacy;
exports.default = ConductsDiplomacy;
//# sourceMappingURL=ConductsDiplomacy.js.map