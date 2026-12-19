"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerTerms = exports.termRules = void 0;
const flags_1 = require("../flags");
const standing_1 = require("../standing");
const relations_1 = require("../relations");
const effects_1 = require("../effects");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const AdvanceTerm_1 = require("@civ-clone/base-deal-term-advance/AdvanceTerm");
const Alliance_1 = require("@civ-clone/library-diplomacy/Declarations/Alliance");
const AllianceTerm_1 = require("@civ-clone/base-deal-term-alliance/AllianceTerm");
const CeasefireTerm_1 = require("@civ-clone/base-deal-term-ceasefire/CeasefireTerm");
const ChoiceMeta_1 = require("@civ-clone/core-client/ChoiceMeta");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const EndTreatyTerm_1 = require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm");
const ExchangeKnowledge_1 = require("@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge");
const Gift_1 = require("@civ-clone/library-diplomacy/Proposals/Gift");
const GoldTerm_1 = require("@civ-clone/base-deal-term-gold/GoldTerm");
const MapsTerm_1 = require("@civ-clone/base-deal-term-maps/MapsTerm");
const Offer_1 = require("@civ-clone/base-diplomacy/Offer");
const carryOut_1 = require("@civ-clone/core-deal/carryOut");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const SellAdvance_1 = require("@civ-clone/library-diplomacy/Proposals/SellAdvance");
const TermCarriedOut_1 = require("@civ-clone/core-deal/Rules/TermCarriedOut");
const TermInRules_1 = require("@civ-clone/core-deal/Rules/TermInRules");
const TermOrder_1 = require("@civ-clone/core-deal/Rules/TermOrder");
const TermPicked_1 = require("@civ-clone/core-deal/Rules/TermPicked");
const UnitTerm_1 = require("@civ-clone/base-deal-term-unit/UnitTerm");
const WarTerm_1 = require("@civ-clone/base-deal-term-war/WarTerm");
const WithdrawalTerm_1 = require("@civ-clone/base-deal-term-withdrawal/WithdrawalTerm");
const registerRules_1 = require("@civ-clone/base-deal-term-advance/registerRules");
const registerRules_2 = require("@civ-clone/base-deal-term-alliance/registerRules");
const registerRules_3 = require("@civ-clone/base-deal-term-ceasefire/registerRules");
const registerRules_4 = require("@civ-clone/base-deal-term-end-treaty/registerRules");
const registerRules_5 = require("@civ-clone/base-deal-term-gold/registerRules");
const registerRules_6 = require("@civ-clone/base-deal-term-maps/registerRules");
const registerRules_7 = require("@civ-clone/base-deal-term-peace/registerRules");
const registerRules_8 = require("@civ-clone/base-deal-term-unit/registerRules");
const registerRules_9 = require("@civ-clone/base-deal-term-war/registerRules");
const registerRules_10 = require("@civ-clone/base-deal-term-withdrawal/registerRules");
const registerVendetta_1 = require("../registerVendetta");
const border_1 = require("../border");
const units_1 = require("../units");
const kinds = [
    ['advance', AdvanceTerm_1.default],
    ['alliance', AllianceTerm_1.default],
    ['ceasefire', CeasefireTerm_1.default],
    ['end-treaty', EndTreatyTerm_1.default],
    ['gold', GoldTerm_1.default],
    ['maps', MapsTerm_1.default],
    ['peace', PeaceTerm_1.default],
    ['unit', UnitTerm_1.default],
    ['war', WarTerm_1.default],
    ['withdrawal', WithdrawalTerm_1.default],
], 
// For a rule about a term: what its deal was put as.
putAsA = (...types) => new Criterion_1.default((term, deal, putAs) => types.some((type) => putAs instanceof type));
/**
 * What Civilization II's talks put in a deal, and how each is given, where its own package doesn't say:
 *
 * - a treaty, as the original signs it (`lib/effects`);
 * - war on a third player: a person goes to war because they were asked to, and a computer player fights for hire;
 * - a unit goes to the nearest of its new player's cities, and may teach them something;
 * - units withdraw: a computer player's from near the person's cities, a person's that the computer player counted.
 */
const termRules = (prefix, dependencies, engine, random) => {
    const rule = (name, Kind, run) => new TermCarriedOut_1.default(`${prefix}:deal/carried-out/${name}`, (0, criteria_1.termIs)(Kind), new Effect_1.default((term, deal, putAs) => run(term, putAs))), treaty = (name, Kind, sign, 
    // How two people sign it, when one offered it to the other: neither is a computer player, whoever minds its seat.
    signOffered = sign) => rule(name, Kind, (term, putAs) => putAs instanceof Offer_1.default
        ? signOffered(dependencies, term.from(), term.to())
        : (0, standing_1.human)(dependencies, term.from())
            ? sign(dependencies, term.to(), term.from())
            : sign(dependencies, term.from(), term.to()));
    return [
        ...kinds.map(([name, kind]) => new TermInRules_1.default(`${prefix}:deal/in-rules/${name}`, (0, criteria_1.kindIs)(kind), new Effect_1.default(() => true))),
        // What a computer player gives for a treaty is handed over before it is signed.
        new TermOrder_1.default(`${prefix}:deal/order/concession-first`, new Criterion_1.default((term) => term instanceof GoldTerm_1.default || term instanceof AdvanceTerm_1.default), putAsA(Gift_1.default), new Effect_1.default(() => carryOut_1.Order.Treaty - 1)),
        // The person pays, or gives their advance, before they're given one.
        new TermOrder_1.default(`${prefix}:deal/order/person-first`, new Criterion_1.default((term) => (0, standing_1.human)(dependencies, term.from())), putAsA(ExchangeKnowledge_1.default, SellAdvance_1.default), new Effect_1.default(() => carryOut_1.Order.HandedOver - 1)),
        treaty('alliance', AllianceTerm_1.default, effects_1.formAlliance),
        treaty('ceasefire', CeasefireTerm_1.default, effects_1.signCeasefire),
        treaty('peace', PeaceTerm_1.default, effects_1.signPeace, effects_1.signPeaceBetweenPeople),
        new TermCarriedOut_1.default(`${prefix}:deal/carried-out/end-alliance`, new Criterion_1.default((term) => term instanceof EndTreatyTerm_1.default &&
            term.treaty() === Alliance_1.default &&
            term.with() === term.to()), new Effect_1.default((term) => {
            (0, relations_1.reputation)(dependencies).adjust(term.from(), 1, 'cancel-alliance');
            (0, effects_1.endAlliance)(dependencies, term.from(), term.to());
            engine.emit('civ2-diplomacy:alliance-cancelled', term.from(), term.to());
        })),
        rule('war', WarTerm_1.default, (term) => {
            const player = term.from(), other = term.to(), target = term.against();
            if ((0, standing_1.human)(dependencies, player)) {
                (0, effects_1.declareWarFor)(dependencies, player, target, other);
                return;
            }
            // A war for hire (`diplo_favor_mercenary_war`, `:2302`): no declaration, so no reputation; one time in two the
            //  target finds out.
            if (!(0, standing_1.atWar)(dependencies, player, target)) {
                (0, effects_1.declareWarQuietly)(dependencies, player, target);
            }
            (0, flags_1.setFlag)(dependencies, player, target, flags_1.AGGRESSOR | flags_1.AGGRESSOR_LONG);
            (0, flags_1.setFlag)(dependencies, player, other, flags_1.MERCENARY);
            (0, flags_1.setBoth)(dependencies, player, target, flags_1.RECENT_CONTACT);
            if (random() < 0.5) {
                if ((0, standing_1.allied)(dependencies, other, target)) {
                    (0, relations_1.attitude)(dependencies).adjust(target, other, 25, 'mercenary');
                    (0, effects_1.endAlliance)(dependencies, other, target);
                }
                else if ((0, standing_1.atPeace)(dependencies, other, target)) {
                    (0, relations_1.attitude)(dependencies).adjust(target, other, 25, 'mercenary');
                    (0, effects_1.declareWarQuietly)(dependencies, other, target);
                    (0, registerVendetta_1.default)(dependencies, target, other);
                }
            }
        }),
        rule('unit', UnitTerm_1.default, (term) => {
            const unit = term.unit(), player = term.to(), terms = (0, units_1.unitTerms)(dependencies, player, unit), [home] = dependencies.cityRegistry
                .getByPlayer(player)
                .sort((a, b) => a.tile().distanceFrom(unit.tile()) -
                b.tile().distanceFrom(unit.tile()));
            unit.transfer(player, null);
            if (home !== undefined) {
                unit.setTile(home.tile());
                unit.setStatus(null);
                unit.applyVisibility();
            }
            // A breakthrough: one time in two its new player learns an advance toward the unit (`str_breakthrough`).
            if (terms.breakthrough !== null && random() < 0.5) {
                dependencies.playerResearchRegistry
                    .getByPlayer(player)
                    .addAdvance(terms.breakthrough);
            }
        }),
        rule('withdrawal', WithdrawalTerm_1.default, (term) => {
            const player = term.from(), host = term.to();
            if ((0, standing_1.human)(dependencies, player)) {
                // The units it counted go to their own nearest cities (`diplo_review_violators`, `:6378-6390`).
                (0, border_1.takeIntruders)(dependencies, host, player).forEach((unit) => (0, effects_1.sendHome)(dependencies, unit));
                (0, flags_1.clearFlag)(dependencies, host, player, flags_1.WITHDRAWAL_DEMANDED);
                return;
            }
            engine.emit('civ2-diplomacy:units-withdrawn', player, host, (0, effects_1.withdrawUnits)(dependencies, player, host));
        }),
        // In an exchange of knowledge, the person picks one of the computer player's advances (`civ_steal_advance`).
        new TermPicked_1.default(`${prefix}:deal/picked/exchange-knowledge`, new Criterion_1.default((open, choices, deal, putAs) => putAs instanceof ExchangeKnowledge_1.default && putAs.answering() !== null), new Effect_1.default(async (open, choices, deal, putAs) => {
            var _a;
            const advances = choices, picked = await dependencies.clientRegistry
                .getByPlayer(open.filledBy())
                .chooseFromList(new ChoiceMeta_1.default(advances.map((term) => term.advance()), 'diplomacy.exchange-knowledge', putAs.answering()));
            return (_a = advances.find((term) => term.advance() === picked)) !== null && _a !== void 0 ? _a : null;
        })),
    ];
};
exports.termRules = termRules;
/** The rest of the terms, in `game`: their own packages' rules, for a game that hasn't got them. */
const registerTerms = (game) => [
    ['base-deal-term-advance:valid', registerRules_1.register],
    ['base-deal-term-alliance:order', registerRules_2.register],
    ['base-deal-term-ceasefire:order', registerRules_3.register],
    ['base-deal-term-end-treaty:valid', registerRules_4.register],
    ['base-deal-term-gold:valid', registerRules_5.register],
    ['base-deal-term-maps:valid', registerRules_6.register],
    ['base-deal-term-peace:order', registerRules_7.register],
    ['base-deal-term-unit:valid', registerRules_8.register],
    ['base-deal-term-war:valid', registerRules_9.register],
    ['base-deal-term-withdrawal:choices', registerRules_10.register],
].forEach(([id, registerTerm]) => {
    if (game.rules.getById(id) === null) {
        registerTerm(game);
    }
});
exports.registerTerms = registerTerms;
exports.default = exports.termRules;
//# sourceMappingURL=terms.js.map