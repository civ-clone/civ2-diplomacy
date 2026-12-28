"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.conductsDiplomacy = void 0;
const ConductsDiplomacy_1 = require("../Rules/ConductsDiplomacy");
/** Whether `player` and `other` deal with each other by this package's rules: unless a `ConductsDiplomacy` rule says not. */
const conductsDiplomacy = ({ ruleRegistry }, player, other) => ruleRegistry
    .process(ConductsDiplomacy_1.default, player, other)
    .every((conducts) => conducts);
exports.conductsDiplomacy = conductsDiplomacy;
exports.default = exports.conductsDiplomacy;
//# sourceMappingURL=conductsDiplomacy.js.map