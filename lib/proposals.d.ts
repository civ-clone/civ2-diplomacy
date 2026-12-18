import {
  AskAlly,
  CancelAlliance,
  DemandTribute,
  DemandWithdrawal,
  ExchangeKnowledge,
  Gift,
  JoinWar,
  OfferCeasefire,
  OfferPeace,
  ProposeAlliance,
  SellAdvance,
  ShareMaps,
} from '@civ-clone/library-diplomacy/Proposals';
import Advance from '@civ-clone/core-science/Advance';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { IProposal } from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Term from '@civ-clone/core-deal/Term';
import Unit from '@civ-clone/core-unit/Unit';
/** A deal's term for gold, an advance or a unit that `from` gives `to`. */
export declare const handedOver: (
  gift: Advance | Gold | Unit,
  from: Player,
  to: Player
) => Term;
/**
 * Civilization II's proposals, each with the deal it puts. A proposal made `about` another is the price of it, or a
 *  concession for it, and is settled on its own, whatever becomes of the other.
 */
export declare const proposals: (ruleRegistry: RuleRegistry) => {
  alliance: (by: Player, negotiation: Negotiation) => ProposeAlliance;
  /** An ally gives whatever it chooses to, if anything. */
  askAlly: (by: Player, negotiation: Negotiation) => AskAlly;
  cancelAlliance: (by: Player, negotiation: Negotiation) => CancelAlliance;
  ceasefire: (by: Player, negotiation: Negotiation) => OfferCeasefire;
  /** `person` gives `advance`, and picks one of the computer player's, if it has any the person lacks. */
  exchange: (
    advance: Advance,
    by: Player,
    person: Player,
    negotiation: Negotiation,
    advances?: Advance[]
  ) => ExchangeKnowledge;
  /**
   * `by` gives `gift`, and anything `also`. As a concession, it is `about` the treaty that comes with it, or the war
   *  it pays for.
   */
  gift: (
    gift: Advance | Gold | Unit,
    by: Player,
    negotiation: Negotiation,
    about?: IProposal | null,
    also?: (Advance | Gold)[]
  ) => Gift;
  peace: (by: Player, negotiation: Negotiation) => OfferPeace;
  /** `by` sells `advance` for `price`. */
  sale: (
    advance: Advance,
    price: Gold,
    by: Player,
    negotiation: Negotiation,
    about?: IProposal | null
  ) => SellAdvance;
  shareMaps: (by: Player, negotiation: Negotiation) => ShareMaps;
  /** The other player gives `tribute`, and anything `also`: demanded, or asked as the price of what it's `about`. */
  tribute: (
    tribute: Advance | Gold,
    by: Player,
    negotiation: Negotiation,
    about?: IProposal | null,
    also?: Advance[]
  ) => DemandTribute;
  /** The other player goes to war with `against`. */
  war: (
    against: Player,
    by: Player,
    negotiation: Negotiation,
    about?: IProposal | null
  ) => JoinWar;
  withdrawal: (by: Player, negotiation: Negotiation) => DemandWithdrawal;
};
export default proposals;
