"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Denunciation = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Dialogue_1 = require("@civ-clone/core-diplomacy/Negotiation/Dialogue");
// After a treaty, a computer player holds against the person their betrayal of another civilization
//  (`diplo_meet_denounce_notorious`, civ-clone/web-renderer#1944): the line it says, and the civilization betrayed.
class Denunciation extends Dialogue_1.default {
    constructor(by, key, about, negotiation, ruleRegistry = RuleRegistry_1.instance) {
        super(by, key, negotiation, ruleRegistry);
        this._about = about;
        this.addKey('about');
    }
    /** The civilization the person betrayed. */
    about() {
        return this._about;
    }
}
exports.Denunciation = Denunciation;
exports.default = Denunciation;
//# sourceMappingURL=Denunciation.js.map