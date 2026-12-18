"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerVendetta = void 0;
const Never_1 = require("@civ-clone/core-diplomacy/Expiries/Never");
const Vendetta_1 = require("@civ-clone/library-diplomacy/Declarations/Vendetta");
const holds_1 = require("@civ-clone/library-diplomacy/lib/holds");
/** `holder` has a vendetta against `against` from now on, if it hasn't one already. */
const registerVendetta = (dependencies, holder, against) => {
    if (!(0, holds_1.hasVendetta)(holder, against, dependencies.interactionRegistry)) {
        dependencies.interactionRegistry.register(new Vendetta_1.default(holder, against, new Never_1.default(), dependencies.ruleRegistry));
    }
};
exports.registerVendetta = registerVendetta;
exports.default = exports.registerVendetta;
//# sourceMappingURL=registerVendetta.js.map