import { AdvanceTerm } from '@civ-clone/base-deal-term-advance/AdvanceTerm';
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
import Alliance from '@civ-clone/library-diplomacy/Declarations/Alliance';
import AllianceTerm from '@civ-clone/base-deal-term-alliance/AllianceTerm';
import CeasefireTerm from '@civ-clone/base-deal-term-ceasefire/CeasefireTerm';
import Deal from '@civ-clone/core-deal/Deal';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import { IProposal } from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Term from '@civ-clone/core-deal/Term';
import Unit from '@civ-clone/core-unit/Unit';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import WarTerm from '@civ-clone/base-deal-term-war/WarTerm';
import WithdrawalTerm from '@civ-clone/base-deal-term-withdrawal/WithdrawalTerm';

type Treaty = new (from: Player, to: Player) => Term;

const otherOf = (by: Player, negotiation: Negotiation): Player =>
    negotiation.players().find((player) => player !== by)!,
  isUnit = (gift: Advance | Gold | Unit): gift is Unit =>
    typeof (gift as Unit).player === 'function';

/** A deal's term for gold, an advance or a unit that `from` gives `to`. */
export const handedOver = (
  gift: Advance | Gold | Unit,
  from: Player,
  to: Player
): Term =>
  gift instanceof Gold
    ? new GoldTerm(from, to, gift.value())
    : isUnit(gift)
    ? new UnitTerm(from, to, gift)
    : new AdvanceTerm(from, to, gift.sourceClass<typeof Advance>());

/**
 * Civilization II's proposals, each with the deal it puts. A proposal made `about` another is the price of it, or a
 *  concession for it, and is settled on its own, whatever becomes of the other.
 */
export const proposals = (ruleRegistry: RuleRegistry) => {
  const treaty = (Kind: Treaty, by: Player, other: Player): Deal =>
    new Deal(by, other, new Kind(by, other), new Kind(other, by));

  return {
    alliance: (by: Player, negotiation: Negotiation): ProposeAlliance =>
      new ProposeAlliance(
        by,
        negotiation,
        ruleRegistry,
        treaty(AllianceTerm, by, otherOf(by, negotiation))
      ),

    /** An ally gives whatever it chooses to, if anything. */
    askAlly: (by: Player, negotiation: Negotiation): AskAlly => {
      const ally = otherOf(by, negotiation);

      return new AskAlly(
        by,
        negotiation,
        ruleRegistry,
        new Deal(
          by,
          ally,
          new OpenTerm(ally, by, [GoldTerm, AdvanceTerm], ally, true)
        )
      );
    },

    cancelAlliance: (by: Player, negotiation: Negotiation): CancelAlliance => {
      const ally = otherOf(by, negotiation);

      return new CancelAlliance(
        by,
        negotiation,
        ruleRegistry,
        new Deal(by, ally, new EndTreatyTerm(by, ally, ally, Alliance))
      );
    },

    ceasefire: (by: Player, negotiation: Negotiation): OfferCeasefire =>
      new OfferCeasefire(
        by,
        negotiation,
        ruleRegistry,
        treaty(CeasefireTerm, by, otherOf(by, negotiation))
      ),

    /** `person` gives `advance`, and picks one of the computer player's, if it has any the person lacks. */
    exchange: (
      advance: Advance,
      by: Player,
      person: Player,
      negotiation: Negotiation,
      // What it is put as being for.
      advances: Advance[] = [advance]
    ): ExchangeKnowledge => {
      const computer = otherOf(person, negotiation);

      return new ExchangeKnowledge(
        advances,
        by,
        negotiation,
        ruleRegistry,
        new Deal(
          by,
          otherOf(by, negotiation),
          handedOver(advance, person, computer),
          new OpenTerm(computer, person, [AdvanceTerm], person, true)
        )
      );
    },

    /**
     * `by` gives `gift`, and anything `also`. As a concession, it is `about` the treaty that comes with it, or the war
     *  it pays for.
     */
    gift: (
      gift: Advance | Gold | Unit,
      by: Player,
      negotiation: Negotiation,
      about: IProposal | null = null,
      also: (Advance | Gold)[] = []
    ): Gift => {
      const other = otherOf(by, negotiation);

      return new Gift(
        gift,
        by,
        negotiation,
        ruleRegistry,
        new Deal(
          by,
          other,
          ...[gift, ...also].map((given) => handedOver(given, by, other)),
          ...(about instanceof OfferCeasefire
            ? treaty(CeasefireTerm, by, other).terms()
            : about instanceof OfferPeace
            ? treaty(PeaceTerm, by, other).terms()
            : about instanceof JoinWar
            ? [new WarTerm(other, by, about.against())]
            : [])
        ),
        about
      );
    },

    peace: (by: Player, negotiation: Negotiation): OfferPeace =>
      new OfferPeace(
        by,
        negotiation,
        ruleRegistry,
        treaty(PeaceTerm, by, otherOf(by, negotiation))
      ),

    /** `by` sells `advance` for `price`. */
    sale: (
      advance: Advance,
      price: Gold,
      by: Player,
      negotiation: Negotiation,
      about: IProposal | null = null
    ): SellAdvance => {
      const buyer = otherOf(by, negotiation);

      return new SellAdvance(
        advance,
        price,
        by,
        negotiation,
        ruleRegistry,
        new Deal(
          by,
          buyer,
          handedOver(advance, by, buyer),
          handedOver(price, buyer, by)
        ),
        about
      );
    },

    shareMaps: (by: Player, negotiation: Negotiation): ShareMaps => {
      const other = otherOf(by, negotiation);

      return new ShareMaps(
        by,
        negotiation,
        ruleRegistry,
        new Deal(by, other, new MapsTerm(by, other), new MapsTerm(other, by))
      );
    },

    /** The other player gives `tribute`, and anything `also`: demanded, or asked as the price of what it's `about`. */
    tribute: (
      tribute: Advance | Gold,
      by: Player,
      negotiation: Negotiation,
      about: IProposal | null = null,
      also: Advance[] = []
    ): DemandTribute => {
      const payer = otherOf(by, negotiation);

      return new DemandTribute(
        tribute,
        by,
        negotiation,
        ruleRegistry,
        new Deal(
          by,
          payer,
          ...[tribute, ...also].map((paid) => handedOver(paid, payer, by))
        ),
        about === null ? 'demand' : 'offer',
        about
      );
    },

    /** The other player goes to war with `against`. */
    war: (
      against: Player,
      by: Player,
      negotiation: Negotiation,
      about: IProposal | null = null
    ): JoinWar => {
      const other = otherOf(by, negotiation);

      return new JoinWar(
        against,
        by,
        negotiation,
        ruleRegistry,
        new Deal(by, other, new WarTerm(other, by, against)),
        about === null ? 'request' : 'offer',
        about
      );
    },

    withdrawal: (by: Player, negotiation: Negotiation): DemandWithdrawal => {
      const other = otherOf(by, negotiation);

      return new DemandWithdrawal(
        by,
        negotiation,
        ruleRegistry,
        new Deal(by, other, new WithdrawalTerm(other, by))
      );
    },
  };
};

export default proposals;
