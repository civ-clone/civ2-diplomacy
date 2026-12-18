"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.proposals = exports.handedOver = void 0;
const AdvanceTerm_1 = require("@civ-clone/base-deal-term-advance/AdvanceTerm");
const Proposals_1 = require("@civ-clone/library-diplomacy/Proposals");
const Alliance_1 = require("@civ-clone/library-diplomacy/Declarations/Alliance");
const AllianceTerm_1 = require("@civ-clone/base-deal-term-alliance/AllianceTerm");
const CeasefireTerm_1 = require("@civ-clone/base-deal-term-ceasefire/CeasefireTerm");
const Deal_1 = require("@civ-clone/core-deal/Deal");
const EndTreatyTerm_1 = require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const GoldTerm_1 = require("@civ-clone/base-deal-term-gold/GoldTerm");
const MapsTerm_1 = require("@civ-clone/base-deal-term-maps/MapsTerm");
const OpenTerm_1 = require("@civ-clone/core-deal/OpenTerm");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const UnitTerm_1 = require("@civ-clone/base-deal-term-unit/UnitTerm");
const WarTerm_1 = require("@civ-clone/base-deal-term-war/WarTerm");
const WithdrawalTerm_1 = require("@civ-clone/base-deal-term-withdrawal/WithdrawalTerm");
const otherOf = (by, negotiation) => negotiation.players().find((player) => player !== by), isUnit = (gift) => typeof gift.player === 'function';
/** A deal's term for gold, an advance or a unit that `from` gives `to`. */
const handedOver = (gift, from, to) => gift instanceof Gold_1.default
    ? new GoldTerm_1.default(from, to, gift.value())
    : isUnit(gift)
        ? new UnitTerm_1.default(from, to, gift)
        : new AdvanceTerm_1.AdvanceTerm(from, to, gift.sourceClass());
exports.handedOver = handedOver;
/**
 * Civilization II's proposals, each with the deal it puts. A proposal made `about` another is the price of it, or a
 *  concession for it, and is settled on its own, whatever becomes of the other.
 */
const proposals = (ruleRegistry) => {
    const treaty = (Kind, by, other) => new Deal_1.default(by, other, new Kind(by, other), new Kind(other, by));
    return {
        alliance: (by, negotiation) => new Proposals_1.ProposeAlliance(by, negotiation, ruleRegistry, treaty(AllianceTerm_1.default, by, otherOf(by, negotiation))),
        /** An ally gives whatever it chooses to, if anything. */
        askAlly: (by, negotiation) => {
            const ally = otherOf(by, negotiation);
            return new Proposals_1.AskAlly(by, negotiation, ruleRegistry, new Deal_1.default(by, ally, new OpenTerm_1.default(ally, by, [GoldTerm_1.default, AdvanceTerm_1.AdvanceTerm], ally, true)));
        },
        cancelAlliance: (by, negotiation) => {
            const ally = otherOf(by, negotiation);
            return new Proposals_1.CancelAlliance(by, negotiation, ruleRegistry, new Deal_1.default(by, ally, new EndTreatyTerm_1.default(by, ally, ally, Alliance_1.default)));
        },
        ceasefire: (by, negotiation) => new Proposals_1.OfferCeasefire(by, negotiation, ruleRegistry, treaty(CeasefireTerm_1.default, by, otherOf(by, negotiation))),
        /** `person` gives `advance`, and picks one of the computer player's, if it has any the person lacks. */
        exchange: (advance, by, person, negotiation, 
        // What it is put as being for.
        advances = [advance]) => {
            const computer = otherOf(person, negotiation);
            return new Proposals_1.ExchangeKnowledge(advances, by, negotiation, ruleRegistry, new Deal_1.default(by, otherOf(by, negotiation), (0, exports.handedOver)(advance, person, computer), new OpenTerm_1.default(computer, person, [AdvanceTerm_1.AdvanceTerm], person, true)));
        },
        /**
         * `by` gives `gift`, and anything `also`. As a concession, it is `about` the treaty that comes with it, or the war
         *  it pays for.
         */
        gift: (gift, by, negotiation, about = null, also = []) => {
            const other = otherOf(by, negotiation);
            return new Proposals_1.Gift(gift, by, negotiation, ruleRegistry, new Deal_1.default(by, other, ...[gift, ...also].map((given) => (0, exports.handedOver)(given, by, other)), ...(about instanceof Proposals_1.OfferCeasefire
                ? treaty(CeasefireTerm_1.default, by, other).terms()
                : about instanceof Proposals_1.OfferPeace
                    ? treaty(PeaceTerm_1.default, by, other).terms()
                    : about instanceof Proposals_1.JoinWar
                        ? [new WarTerm_1.default(other, by, about.against())]
                        : [])), about);
        },
        peace: (by, negotiation) => new Proposals_1.OfferPeace(by, negotiation, ruleRegistry, treaty(PeaceTerm_1.default, by, otherOf(by, negotiation))),
        /** `by` sells `advance` for `price`. */
        sale: (advance, price, by, negotiation, about = null) => {
            const buyer = otherOf(by, negotiation);
            return new Proposals_1.SellAdvance(advance, price, by, negotiation, ruleRegistry, new Deal_1.default(by, buyer, (0, exports.handedOver)(advance, by, buyer), (0, exports.handedOver)(price, buyer, by)), about);
        },
        shareMaps: (by, negotiation) => {
            const other = otherOf(by, negotiation);
            return new Proposals_1.ShareMaps(by, negotiation, ruleRegistry, new Deal_1.default(by, other, new MapsTerm_1.default(by, other), new MapsTerm_1.default(other, by)));
        },
        /** The other player gives `tribute`, and anything `also`: demanded, or asked as the price of what it's `about`. */
        tribute: (tribute, by, negotiation, about = null, also = []) => {
            const payer = otherOf(by, negotiation);
            return new Proposals_1.DemandTribute(tribute, by, negotiation, ruleRegistry, new Deal_1.default(by, payer, ...[tribute, ...also].map((paid) => (0, exports.handedOver)(paid, payer, by))), about === null ? 'demand' : 'offer', about);
        },
        /** The other player goes to war with `against`. */
        war: (against, by, negotiation, about = null) => {
            const other = otherOf(by, negotiation);
            return new Proposals_1.JoinWar(against, by, negotiation, ruleRegistry, new Deal_1.default(by, other, new WarTerm_1.default(other, by, against)), about === null ? 'request' : 'offer', about);
        },
        withdrawal: (by, negotiation) => {
            const other = otherOf(by, negotiation);
            return new Proposals_1.DemandWithdrawal(by, negotiation, ruleRegistry, new Deal_1.default(by, other, new WithdrawalTerm_1.default(other, by)));
        },
    };
};
exports.proposals = proposals;
exports.default = exports.proposals;
//# sourceMappingURL=proposals.js.map